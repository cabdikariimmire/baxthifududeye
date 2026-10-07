const KnowledgeEntry = require('../../models/KnowledgeEntry');
const SiteSettings = require('../../models/SiteSettings');
const OpenRouterAdapter = require('./OpenRouterAdapter');
const { DEFAULT_KNOWLEDGE_ENTRIES } = require('./defaultKnowledge');

class ChatbotService {
  /**
   * Seed default knowledge base entries if empty
   */
  static async seedKnowledgeIfEmpty() {
    try {
      const count = await KnowledgeEntry.countDocuments();
      if (count === 0) {
        await KnowledgeEntry.insertMany(DEFAULT_KNOWLEDGE_ENTRIES);
        console.log(`[Chatbot] Seeded ${DEFAULT_KNOWLEDGE_ENTRIES.length} default knowledge entries.`);
      }
    } catch (err) {
      console.warn('[Chatbot] Failed to seed default knowledge entries:', err.message);
    }
  }

  /**
   * Normalize user text for lexical and semantic keyword matching
   */
  static normalizeText(text = '') {
    if (!text) return '';
    return text
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // strip tashkeel
      .replace(/[^\w\s\u0600-\u06FF]/g, ' ')
      .trim();
  }

  /**
   * Detect language (Arabic, Somali, or English)
   */
  static detectLanguage(text = '') {
    const raw = text.toLowerCase();
    // Somali indicators (words/roots)
    const somaliPatterns = [
      /\b(sideen|maxaan|waa|ku|waxaan|maamulka|qoraa|isticmaalaa|raadiyaa|mahadsanid|fadlan|haye|soomaali|buug|cashar|qoraalka|habka|sidee|xagee|yidhi|waxaad)\b/i,
      /\b(step|cilmi|baaris|baadhid|fasir|muxuu)\b/i
    ];
    if (somaliPatterns.some((pattern) => pattern.test(raw))) {
      return 'so';
    }

    // Arabic script check
    if (/[\u0600-\u06FF]/.test(text)) {
      return 'ar';
    }

    // Default English if latin
    return 'en';
  }

  /**
   * Retrieve active tutorial videos from SiteSettings
   */
  static async getTutorialVideos() {
    try {
      const settings = await SiteSettings.getSettings();
      const v = settings?.tutorialVideos || {};
      return {
        video1: {
          videoUrl: v.video1?.videoUrl || v.video1?.url || '',
          title: v.video1?.title || 'كيف تحصل على المعلومات',
          description: v.video1?.description || 'شرح طريقة الحصول على المعلومات وتجهيزها قبل البدء في إنشاء البحث.'
        },
        video2: {
          videoUrl: v.video2?.videoUrl || v.video2?.url || '',
          title: v.video2?.title || 'كيف تستخدم المنصة لإنشاء البحث',
          description: v.video2?.description || 'شرح طريقة استخدام المنصة وتحويل المعلومات التي تم جمعها إلى بحث أكاديمي.'
        }
      };
    } catch (err) {
      return {
        video1: { videoUrl: '', title: 'كيف تحصل على المعلومات', description: '' },
        video2: { videoUrl: '', title: 'كيف تستخدم المنصة لإنشاء البحث', description: '' }
      };
    }
  }

  /**
   * Lexical search & ranking over active KnowledgeBase entries
   */
  static async findRelevantKnowledge(query = '', context = {}) {
    const normalizedQuery = this.normalizeText(query);
    const ARABIC_STOP_WORDS = new Set(['ما', 'هي', 'هو', 'في', 'من', 'عن', 'مع', 'هل', 'او', 'ثم', 'ان', 'أن', 'لا', 'قد', 'لو', 'ذا', 'ذو', 'ذي', 'كم', 'هذا', 'هذه']);
    const queryTokens = normalizedQuery
      .split(/\s+/)
      .filter((w) => w.length > 2 && !ARABIC_STOP_WORDS.has(w));

    // Retrieve active entries
    const entries = await KnowledgeEntry.find({ isActive: true }).lean();
    if (!entries || entries.length === 0) return [];

    const scored = entries.map((entry) => {
      let score = 0;
      const normQ = this.normalizeText(entry.question);
      const normA = this.normalizeText(entry.answer);
      const normTitle = this.normalizeText(entry.title);

      // Exact substring matching
      if (normQ.includes(normalizedQuery) || normalizedQuery.includes(normQ)) score += 15;
      if (normTitle.includes(normalizedQuery)) score += 10;

      // Keyword & token overlap
      queryTokens.forEach((token) => {
        if (normQ.includes(token)) score += 3;
        if (normTitle.includes(token)) score += 2;
        if (normA.includes(token)) score += 1;

        if (Array.isArray(entry.keywords)) {
          entry.keywords.forEach((kw) => {
            const normKw = this.normalizeText(kw);
            if (normKw === token) score += 5;
            else if (normKw.includes(token) || token.includes(normKw)) score += 3;
          });
        }
      });

      // Context matching bonus (only if there is lexical relevance)
      if (score > 0 && context.stepNumber) {
        const stepTermAr = `خطوه ${context.stepNumber}`;
        const stepTermEn = `step ${context.stepNumber}`;
        if (normTitle.includes(stepTermAr) || normTitle.includes(stepTermEn)) score += 8;
        if (normQ.includes(stepTermAr) || normQ.includes(stepTermEn)) score += 8;
      }

      // Priority boost (only if there is lexical relevance)
      if (score > 0) {
        score += (entry.priority || 0);
      }

      return { ...entry, score };
    });

    return scored
      .filter((e) => e.score > 2)
      .sort((a, b) => b.score - a.score);
  }

  /**
   * Determine whether a tutorial video should be recommended
   */
  static detectVideoRecommendation(query = '', matchedKnowledge = []) {
    const norm = this.normalizeText(query);

    // Video 1 keywords: Search information, references, sources, finding research data
    const v1Tokens = ['معلومات', 'مصادر', 'مراجع', 'بحث عن', 'احصل', 'كتب', 'raadiyaa', 'information', 'sources', 'data', 'references'];
    const matchesV1 = v1Tokens.some((t) => norm.includes(t));

    // Video 2 keywords: How to use platform, step by step, create research, website guide
    const v2Tokens = ['استخدام', 'الموقع', 'المنصة', 'انشاء البحث', 'طريقة العمل', 'شرح الموقع', 'isticmaalaa', 'how to use', 'platform'];
    const matchesV2 = v2Tokens.some((t) => norm.includes(t));

    if (matchesV1 && !matchesV2) return 'video1';
    if (matchesV2 && !matchesV1) return 'video2';
    if (matchesV2 && matchesV1) return 'video2';

    // If top matched entry has an explicit video
    if (matchedKnowledge.length > 0 && matchedKnowledge[0].relatedVideo && matchedKnowledge[0].relatedVideo !== 'none') {
      return matchedKnowledge[0].relatedVideo;
    }

    return 'none';
  }

  static getSomaliStepHelp(stepNumber, context = {}) {
    switch (Number(stepNumber)) {
      case 1:
        return "Tallaabada 1 (Daboolka & Xogta Cilmi-baarista): Waxaad ku buuxinaysaa xogta jaamacadda, kuliyadda, cinwaanka cilmi-baarista, magaca ardayga iyo macallinka kormeeraha.";
      case 2:
        return "Tallaabada 2 (Hordhaca & Qorshaha): Waxaad ku qoraysaa hordhaca cilmi-baarista, ahmiyadda, ujeedooyinka, iyo qorshaha cutubyada.";
      case 3:
        return "Tallaabada 3 (Qaab-dhismeedka): Waxaad ku habaynaysaa Mabaaxith-ta iyo Mataalib-ta cilmi-baaristaada.";
      case 4:
        return `Tallaabada 4 (Nuxurka & Mataalib-ta): Waxaad halkan ku qoraysaa faahfaahinta nuxurka ${context.matlab || 'Matlab-ka'}${context.mabhath ? ` ee ku jira ${context.mabhath}` : ''}, waxaadna ku dari kartaa Footnotes (Xigashooyinka hoose) adoo riixaya batoonka gelinta xigashada. Fiiro gaar ah: Qaybaha (Furuucda) waa ikhtiyaari.`;
      case 5:
        return "Tallaabada 5 (Gunaanadka): Waxaad ku qoraysaa natiijooyinka cilmi-baarista iyo talooyinka.";
      case 6:
        return "Tallaabada 6 (Tixraacyada & Ilaha): Waxaa si toos ah looga soo saarayaa footnotes-ka oo loogu habaynayaa hab alifbaayaysan.";
      case 7:
        return "Tallaabada 7 (Tusmada Mawduucyada): Tusmada cilmi-baarista iyo bogagga u dhigma.";
      case 8:
      case 9:
        return "Tallaabada 8 & 9 (Hor-u-eegidda A4 & Daabacaadda PDF): Waxaad arki kartaa qaabka A4 ee rasmiga ah waxaadna u soo dejisan kartaa PDF ahaan.";
      default:
        return "Waxaad isticmaali kartaa tillaabooyinka cilmi-baarista adoo mid mid u buuxinaya xogta la rabo.";
    }
  }

  static getContextualStepHelp(context = {}, lang = 'ar') {
    const stepNum = context.stepNumber;
    if (stepNum === 4) {
      return `أنت الآن في ${context.stepTitle || 'الخطوة 4: محتوى المطالب والفروع'}.\n${context.mabhath ? `• المبحث الحالي: ${context.mabhath}\n` : ''}${context.matlab ? `• المطلب الحالي: ${context.matlab}\n` : ''}\nالمطلوب في هذه الخطوة:\n1. كتابة المتن والمادة العلمية في مساحة التحرير الخاصة بالمطلب.\n2. إدراج الحواشي التوثيقية (Footnotes) عند موضع المؤشر.\n3. تظهر عبارة "وفيه مطلبان" تلقائياً في بداية أول مطلب بالمبحث.\n4. يمكنك إضافة فروع اختيارية من زر (إدراج فرع) إذا كانت خطتك تتضمن فروعاً.`;
    }
    if (stepNum === 2) {
      return `أنت الآن في ${context.stepTitle || 'الخطوة 2: المقدمة والخطة'}.\nالمطلوب في هذه الخطوة:\n1. كتابة افتتاحية المقدمة والحمد والثناء.\n2. صياغة مشكلة البحث، أهدافه، وأهميته، والمنهج المتبع.\n3. تدوين خطة البحث المبدئية التي سيتم اعتمادها في شجرة الخطوة 3.`;
    }
    if (stepNum === 3) {
      return `أنت الآن في ${context.stepTitle || 'الخطوة 3: هيكلية البحث'}.\nالمطلوب هنا:\n1. تحديد عدد المباحث والمطالب بدقة.\n2. مراجعة أسماء المباحث والمطالب وإضافة أي فروع لازمة.\n3. هذه الهيكلية تحكم شريط المطالب في الخطوة 4 وفهرس الموضوعات في الخطوة 7.`;
    }
    if (stepNum === 6) {
      return `أنت الآن في ${context.stepTitle || 'الخطوة 6: المصادر والمراجع'}.\nتُستخرج المراجع تلقائياً من هوامش صفحات البحث وتُرتب أبجدياً وتصاعدياً وفق المعايير الأكاديمية دون تكرار.`;
    }
    return `أنت الآن في ${context.stepTitle || 'خطوات إعداد البحث الأكاديمي'}. يمكنك كتابة وتعديل بيانات البحث وفق الترتيب الأكاديمي المعتمد.`;
  }

  /**
   * Generate an intelligent, platform-grounded response
   * @param {object} options
   * @param {string} options.query - User's message
   * @param {object} options.context - Current page/step context
   * @param {Array}  options.conversationHistory - Recent messages
   * @param {object|null} options.researchContext - FIX 5: The authenticated user's research data (server-verified ownership)
   */
  static async generateAssistantResponse({ query, context = {}, conversationHistory = [], researchContext = null }) {
    const lang = this.detectLanguage(query);
    const normalizedQuery = this.normalizeText(query);
    const videos = await this.getTutorialVideos();
    const relevantKnowledge = await this.findRelevantKnowledge(query, context);

    const recommendedVideoKey = this.detectVideoRecommendation(query, relevantKnowledge);
    let videoData = null;
    if (recommendedVideoKey === 'video1') {
      const v1 = videos.video1 || {};
      videoData = {
        key: 'video1',
        title: v1.title || 'كيف تحصل على المعلومات',
        description: v1.description || 'شرح طريقة الحصول على المعلومات وتجهيزها قبل البدء في إنشاء البحث.',
        url: v1.videoUrl || ''
      };
    } else if (recommendedVideoKey === 'video2') {
      const v2 = videos.video2 || {};
      videoData = {
        key: 'video2',
        title: v2.title || 'كيف تستخدم المنصة لإنشاء البحث',
        description: v2.description || 'شرح طريقة استخدام المنصة وتحويل المعلومات التي تم جمعها إلى بحث أكاديمي.',
        url: v2.videoUrl || ''
      };
    }

    // Default suggested follow-up questions
    let defaultSuggestions = [
      'كيف أستخدم الموقع؟',
      'كيف أبحث عن المعلومات والمصادر؟',
      'كيف أضيف حاشية أو هامشاً؟',
      'تحدث مع الإدارة'
    ];
    if (lang === 'so') {
      defaultSuggestions = [
        'Sideen mareegta u isticmaalaa?',
        'Xogta research-ka sideen u raadiyaa?',
        'Sideen footnote u geliyaa?',
        'La hadal maamulka'
      ];
    } else if (lang === 'en') {
      defaultSuggestions = [
        'How to use the website?',
        'How to search for sources?',
        'How do I add a footnote?',
        'Contact Admin'
      ];
    }

    // Safety & Boundaries: Detect off-topic or unknown queries
    const platformKeywords = [
      'بحث', 'منصة', 'موقع', 'خطوة', 'غلاف', 'مقدمة', 'خطة', 'هيكلية', 'مباحث', 'مبحث',
      'مطالب', 'مطلب', 'فرع', 'فروع', 'حاشية', 'حواشي', 'هامش', 'هوامش', 'خاتمة', 'مصادر',
      'مراجع', 'فهرس', 'تصدير', 'طباعة', 'جامعة', 'كلية', 'pdf', 'a4', 'research', 'step',
      'matlab', 'mabhath', 'tallaabo', 'xog', 'qor', 'isticmaal', 'bilaab'
    ];
    const isPlatformRelated =
      Boolean(context.stepNumber) ||
      Boolean(context.mabhath) ||
      platformKeywords.some((kw) => normalizedQuery.includes(kw));

    if (!isPlatformRelated) {
      if (lang === 'so') {
        return {
          text: "Ma hubo inaan si sax ah uga jawaabi karo su'aashan, waayo waxaan ku takhasusay hagidda cilmi-baarista iyo mareegtan oo keliya. Waxaan kuu gudbin karaa maamulka haddii aad u baahan tahay.",
          suggestedVideo: 'none',
          videoData: null,
          suggestedQuestions: ['La hadal maamulka', 'Sideen mareegta u isticmaalaa?'],
          isEscalation: true
        };
      }
      if (lang === 'en') {
        return {
          text: "I am not sure I can answer this question accurately, as I am specialized only in the academic research platform. I can escalate this to the administration for you.",
          suggestedVideo: 'none',
          videoData: null,
          suggestedQuestions: ['Contact Admin', 'How to use website?'],
          isEscalation: true
        };
      }
      return {
        text: "لست متأكداً من الإجابة الدقيقة على هذا السؤال؛ حيث أنني مخصص حصرياً للمساعدة في إعداد الأبحاث الأكاديمية واستخدام هذه المنصة. يمكنك التواصل مع الإدارة لمساعدتك.",
        suggestedVideo: 'none',
        videoData: null,
        suggestedQuestions: ['تواصل مع الإدارة', 'كيف أبدأ بحثي الجديد؟'],
        isEscalation: true
      };
    }

    // Multi-language Somali handler
    if (lang === 'so') {
      const stepMatch = normalizedQuery.match(/(?:step|tallaabo|tallaabada)\s*(\d+)/i);
      const stepNum = stepMatch ? Number(stepMatch[1]) : context.stepNumber;
      if (stepNum) {
        return {
          text: this.getSomaliStepHelp(stepNum, context),
          suggestedVideo: recommendedVideoKey,
          videoData,
          suggestedQuestions: defaultSuggestions,
          isEscalation: false
        };
      }
      if (normalizedQuery.includes('matlab') || normalizedQuery.includes('mabhath') || normalizedQuery.includes('qoraa')) {
        return {
          text: `Tallaabada 4 (Nuxurka Mataalib-ta): Waxaad ku qoraysaa nuxurka qoraalka ${context.matlab || 'Matlab-ka'}. Waxaad ku dari kartaa Footnotes (xigashooyinka hoose) adoo riixaya batoonka gelinta xigashada. Fiiro gaar ah: Qaybaha (Furuucda) waa ikhtiyaari.`,
          suggestedVideo: recommendedVideoKey,
          videoData,
          suggestedQuestions: defaultSuggestions,
          isEscalation: false
        };
      }
      if (recommendedVideoKey === 'video1') {
        return {
          text: "Si aad u hesho xogta iyo tixraacyada cilmi-baaristaada, fadlan daawo muuqaalka gaarka ah ee sharaxaya sida loo raadiyo xogta cilmi-baarista.",
          suggestedVideo: 'video1',
          videoData,
          suggestedQuestions: defaultSuggestions,
          isEscalation: false
        };
      }
      if (recommendedVideoKey === 'video2') {
        return {
          text: "Si aad u barato sida mareegta loo isticmaalo talaabo-tallaabo, fadlan daawo muuqaalka hoose ee sharaxaya adeegsiga goobta.",
          suggestedVideo: 'video2',
          videoData,
          suggestedQuestions: defaultSuggestions,
          isEscalation: false
        };
      }
    }

    // Contextual Step Help Handler
    if (context.stepNumber) {
      const isContextualQuestion = /ماذا اكتب|ما المطلوب|كيف اعمل هنا|ماذا افعل|شرح الصفحه|ما هي هذه الخطوه|هذه الصفحه|ماذا اكتب هنا|halkan maxaan/i.test(normalizedQuery);
      if (isContextualQuestion) {
        return {
          text: this.getContextualStepHelp(context, lang),
          suggestedVideo: recommendedVideoKey,
          videoData,
          suggestedQuestions: defaultSuggestions,
          isEscalation: false
        };
      }
    }

    // 1. If high confidence match from Knowledge Base (score >= 8)
    const topMatch = relevantKnowledge[0];
    if (topMatch && topMatch.score >= 12) {
      let finalAnswer = topMatch.answer;

      // In case user asked in Somali or English and knowledge base entry is Arabic, we can translate via LLM or present answer cleanly
      if (lang === 'so' || lang === 'en') {
        try {
          const llm = new OpenRouterAdapter();
          const translatePrompt = `You are the polite AI assistant for the Academic Research Platform (منصة بحوثي الأكاديمية).
Translate and adapt the following authoritative answer into natural ${lang === 'so' ? 'Somali' : 'English'}, preserving all specific step and website details faithfully:

Original Question: "${query}"
Context: User is on step "${context.stepTitle || 'General'}"
Approved Answer:
${topMatch.answer}

Respond ONLY with the translated helpful message without metadata.`;

          const translated = await llm._callOpenRouter([
            { role: 'system', content: 'You are an accurate, polite academic research platform AI assistant.' },
            { role: 'user', content: translatePrompt }
          ]);
          if (translated) {
            // OpenRouter with json_object mode might return JSON or raw string; fallback gracefully
            try {
              const parsed = JSON.parse(translated);
              finalAnswer = parsed.response || parsed.answer || parsed.message || translated;
            } catch (_) {
              finalAnswer = translated;
            }
          }
        } catch (_) {
          // Keep original answer if translation service fails
        }
      }

      return {
        text: finalAnswer,
        suggestedVideo: recommendedVideoKey,
        videoData,
        suggestedQuestions: defaultSuggestions,
        isEscalation: false
      };
    }

    // 2. If medium confidence or conversational, call OpenRouter grounded in knowledge context
    const knowledgeSnippet = relevantKnowledge.slice(0, 4).map((k) => `[الموضوع: ${k.title}]\nالسؤال: ${k.question}\nالإجابة المعتمدة: ${k.answer}`).join('\n\n');

    // FIX 5: Build research-aware section for system prompt
    let researchSection = '';
    if (researchContext) {
      researchSection = `
بيانات بحث المستخدم الحالي (مصدر موثوق ومرخّص - يمكنك الإجابة استناداً إليه):
- عنوان البحث: ${researchContext.title}
- الخطوة الحالية في البحث: ${researchContext.currentStep}
- هيكلية البحث (المباحث والمطالب):
${researchContext.structureSummary || 'لم يحدد بعد'}
- ملخص المقدمة:
${researchContext.introductionSummary || 'لم تكتب بعد'}
- ملخص الخاتمة:
${researchContext.conclusionSummary || 'لم تكتب بعد'}
- ملخص محتوى المطالب:
${researchContext.topicsSummary || 'لم يكتب بعد'}
- ملخص الحواشي:
${researchContext.footnotesSummary || 'لا توجد حواشي حتى الآن'}

قاعدة أمان صارمة: إذا سأل المستخدم عن معلومة غير موجودة في بيانات بحثه أعلاه، قل صراحةً أن هذه المعلومة غير متوفرة في بحثه حتى الآن. لا تخترع أو تفترض محتوى.`;
    }

    const systemPrompt = `أنت مساعد الذكاء الاصطناعي الأكاديمي الحصري لمنصة بحوثي الأكاديمية (Academic Research Platform).
قواعد العمل الصارمة:
1. أجب فقط بناءً على دليل المنصة والخطوات الفعلية للبحث:
   - الخطوة 1: الغلاف (الجامعة، الكلية، العنوان، الباحث والمشرف).
   - الخطوة 2: المقدمة وخطة البحث (أهداف، أهمية، خطة المباحث).
   - الخطوة 3: هيكلية البحث (توزيع المباحث والمطالب والفروع).
   - الخطوة 4: محتوى المطالب (كتابة المتن والهوامش السفلية، وعبارة وفيه مطلبان تلقائياً في بداية المبحث).
   - الخطوة 5: الخاتمة والنتائج والتوصيات.
   - الخطوة 6: المصادر والمراجع والترتيب الأبجدي المستخرج من الهوامش.
   - الخطوة 7: فهرس الموضوعات ومطابقة الصفحات.
   - الخطوة 8: معاينة البحث الحية بنظام A4.
   - الخطوة 9: تصدير البحث كملف PDF فقط.
2. قاعدة الفروع: الفروع اختيارية تماماً، ولا تنشأ تلقائياً.
3. قاعدة الهوامش: توضع عند موضع المؤشر في الخطوة 4 عبر زر "إضافة هامش".
4. سياق المستخدم الحالي:
   - الخطوة الحالية: ${context.stepNumber ? `الخطوة ${context.stepNumber}: ${context.stepTitle || ''}` : 'الصفحة العامة'}
   - المبحث المختار: ${context.mabhath || 'غير محدد'}
   - المطلب المختار: ${context.matlab || 'غير محدد'}
   - الفرع: ${context.branch || 'لا يوجد فرع'}
5. اللغة: أجب بنفس لغة المستخدم بدقة وطبيعية (${lang === 'so' ? 'الصومالية (Af-Soomaali)' : lang === 'en' ? 'الإنجليزية' : 'العربية'}).
6. إذا لم تكن متأكداً بنسبة 100% من الإجابة أو لم تجدها في دليل المنصة المعتمد، اعترف بعدم التأكد واقترح التحويل للإدارة فوراً، ولا تخترع ميزات غير موجودة.
7. أرجع إجابتك دائماً بتنسيق JSON صالح على الشكل التالي:
{"answer": "نص الإجابة هنا..."}
${researchSection ? `\n${researchSection}` : ''}
دليل المنصة المعتمد للاستئناس:
${knowledgeSnippet || 'لا توجد معلومات إضافية مطابقة.'}`;


    try {
      const llm = new OpenRouterAdapter();
      const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.slice(-4).map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text
        })),
        { role: 'user', content: query }
      ];

      const rawResponse = await llm._callOpenRouter(messages);
      let parsedResponse = '';
      if (typeof rawResponse === 'object' && rawResponse !== null) {
        parsedResponse = rawResponse.answer || rawResponse.response || rawResponse.message || JSON.stringify(rawResponse);
      } else {
        try {
          const json = JSON.parse(rawResponse);
          parsedResponse = json.answer || json.response || json.message || rawResponse;
        } catch (_) {
          parsedResponse = rawResponse;
        }
      }

      // Check if response indicates inability or failure
      const isUncertain = /لم أجد|لست متأكداً|غير متأكد|لا أعلم|ma hubo|waxaan kuu gudbin|not sure|cannot answer/i.test(parsedResponse);

      return {
        text: parsedResponse,
        suggestedVideo: recommendedVideoKey,
        videoData,
        suggestedQuestions: defaultSuggestions,
        isEscalation: isUncertain
      };
    } catch (err) {
      // Graceful Fallback if LLM or API is unavailable
      if (lang === 'so') {
        return {
          text: "Ma hubo inaan si sax ah uga jawaabi karo su'aashan xilligan. Waxaan kuu gudbin karaa maamulka si ay kaaga caawiyaan.",
          suggestedVideo: recommendedVideoKey,
          videoData,
          suggestedQuestions: ['La hadal maamulka', 'Sideen mareegta u isticmaalaa?'],
          isEscalation: true
        };
      }
      if (lang === 'en') {
        return {
          text: "I am not completely sure how to answer this question accurately right now. I can escalate your request to the human administration.",
          suggestedVideo: recommendedVideoKey,
          videoData,
          suggestedQuestions: ['Contact Admin', 'How to use website?'],
          isEscalation: true
        };
      }
      return {
        text: "لست متأكداً تماماً من الإجابة الدقيقة على هذا السؤال وفق دليل المنصة الحالي. يمكنك التواصل مباشرة مع الإدارة لمساعدتك.",
        suggestedVideo: recommendedVideoKey,
        videoData,
        suggestedQuestions: ['تواصل مع الإدارة', 'كيف أستخدم الموقع؟'],
        isEscalation: true
      };
    }
  }
}

module.exports = ChatbotService;
