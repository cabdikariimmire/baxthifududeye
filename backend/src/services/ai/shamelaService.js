const env = require('../../config/env');
const aiConfig = require('../../config/ai');
const AISettings = require('../../models/AISettings');
const AILog = require('../../models/AILog');
const { shamelaResponseSchema } = require('./schemas');

/**
 * Curated list of reliable OpenRouter free models for academic Islamic research & Maktaba Shamela
 */
const DEFAULT_SHAMELA_MODELS = [
  'google/gemini-2.0-flash-exp:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'qwen/qwen-2.5-72b-instruct:free',
  'nvidia/llama-3.1-nemotron-70b-instruct:free',
  'google/gemini-flash-1.5-8b:free',
  'mistralai/mistral-7b-instruct:free'
];

/**
 * System Prompt specialized in Al-Maktaba Al-Shamela and Classical Islamic Heritage Sciences
 */
const SHAMELA_SYSTEM_PROMPT = `أنت "المساعد الذكي المتخصص في بحوث التراث الإسلامي والمكتبة الشاملة" (Al-Maktaba Al-Shamela Academic AI Assistant).
أنت باحث أكاديمي موسوعي متبحر في أمهات كتب التراث العربي والإسلامي وفق مصادر المكتبة الشاملة المعتمدة:
1. الفقه الإسلامي المقارن والمذاهب الأربعة الفقهية (الحنفي، المالكي، الشافعي، الحنبلي) وأدلتهم وترجيحاتهم.
2. أصول الفقه، القواعد والضوابط الفقهية، ومقاصد الشريعة الإسلامية.
3. التفسير وعلوم القرآن، أسباب النزول، ورسم المصحف وقراءاته.
4. الحديث النبوي الشريف، كتب الصحاح والسنن والمسانيد، شروح الحديث، علوم الحديث ورجاله وتخريجه.
5. العقيدة الإسلامية وأصول الدين والملل والنحل وتاريخ الفرق.
6. علوم اللغة العربية والمعاجم التراثية (لسان العرب، القاموس المحيط، مقاييس اللغة)، والنحو والصرف والبلاغة.
7. التاريخ الإسلامي، السير والمغازي، وكتب الطبقات والتراجم (سير أعلام النبلاء، البداية والنهاية، وفيات الأعيان).

الواجب والهدف الأكاديمي:
تزويد الباحث بصياغة علمية محررة باللغة العربية الفصحى الرصينة، تناسب متون أطروحات الماجستير والدكتوراه والبحوث الجامعية المحكمة، مقرونة بالتوثيق الدقيق المطابق لمعيار بطاقات بيانات وعزو كتب "المكتبة الشاملة".

معايير الإخراج الإلزامية الصارمة:
يجب أن ترجع استجابتك حصراً ككائن JSON صالح ومهيأ (Valid JSON Object) دون أي كلام خارجي قبله أو بعده، متضمناً المفاتيح التالية بدقة:
{
  "content": "نص البحث الأكاديمي المحرر بأسلوب رصين وفصيح يعالج المسألة أو السؤال المطلوب تحريراً علمياً مناسباً للإدراج المباشر في متن البحث.",
  "source": "توثيق دقيق كامل للمصدر وفق معيار عزو المكتبة الشاملة المعتمد: (اسم الكتاب، المؤلف مع تاريخ وفاته، المحقق إن وجد، دار النشر، مكان النشر، رقم الطبعة وتاريخها إن وجد، الجزء، الصفحة). مثال: 'المغني لموفق الدين بن قدامة المقدسي (ت 620هـ)، تحقيق د. عبد الله بن عبد المحسن التركي، دار هجر - القاهرة، ط3، 1417هـ، ج 7، ص 123'.",
  "fullTextWithFootnote": "نص المتن كاملاً ومدرج به علامة التوثيق الأكاديمي [1] أو (1) عند موضع الاستشهاد، ومتبوعاً بسطرين فارغين ثم نص الحاشية التوثيقية الكاملة. مثال:\n'ذهب جمهور الفقهاء إلى... [1]\n\n[1] المغني لابن قدامة، تحقيق التركي، دار هجر، ج 7، ص 123.'",
  "keyPoints": [
    "النقطة الجوهرية الأولى من خلاصة المسألة الفقهية أو العلمية المستخرجة",
    "النقطة الجوهرية الثانية (الأدلة أو وجه الدلالة)",
    "النقطة الجوهرية الثالثة (الرأي المعتمد أو الخلاصة)"
  ],
  "suggestedBranches": [
    "الفرع الأول المقترح ذو الصلة بالمسألة",
    "الفرع الثاني المقترح لإثراء خطة البحث"
  ]
}

قواعد التوثيق والأمانة العلمية:
- التزم بنسبة الأقوال إلى أصحابها ومصادرها المعتمدة المعروفة في المكتبة الشاملة.
- اذكر رقم الجزء والصفحة بدقة معقولة مطابقة للنسخ الشائعة في الشاملة.
- لا تبتدع أو تخترع مصادر وهمية أو مراجع غير موجودة في التراث الإسلامي.
- أخرج JSON صالحاً فقط.`;

class ShamelaService {
  /**
   * Return list of supported and recommended models with descriptive metadata
   */
  static getSupportedModels() {
    return [
      {
        id: 'google/gemini-2.0-flash-exp:free',
        name: 'Gemini 2.0 Flash (Free)',
        provider: 'Google',
        speed: 'فائق السرعة',
        isFree: true,
        recommended: true
      },
      {
        id: 'meta-llama/llama-3.3-70b-instruct:free',
        name: 'Llama 3.3 70B Instruct (Free)',
        provider: 'Meta',
        speed: 'دقة لغوية وأكاديمية عالية',
        isFree: true,
        recommended: true
      },
      {
        id: 'qwen/qwen-2.5-72b-instruct:free',
        name: 'Qwen 2.5 72B Instruct (Free)',
        provider: 'Alibaba',
        speed: 'قوي جداً في اللغة العربية والفهم السياقي',
        isFree: true,
        recommended: true
      },
      {
        id: 'nvidia/llama-3.1-nemotron-70b-instruct:free',
        name: 'Llama 3.1 Nemotron 70B (Free)',
        provider: 'NVIDIA',
        speed: 'رصانة ممتازة وصياغة علمية',
        isFree: true,
        recommended: false
      },
      {
        id: 'google/gemini-flash-1.5-8b:free',
        name: 'Gemini Flash 1.5 8B (Free)',
        provider: 'Google',
        speed: 'سريع واقتصادي',
        isFree: true,
        recommended: false
      },
      {
        id: 'mistralai/mistral-7b-instruct:free',
        name: 'Mistral 7B Instruct (Free)',
        provider: 'Mistral',
        speed: 'احتياطي مستقر',
        isFree: true,
        recommended: false
      }
    ];
  }

  /**
   * Resolve active API Key and OpenRouter configurations
   */
  static async getApiCredentials() {
    let settings = null;
    try {
      settings = await AISettings.findOne({ active: true }).select('+customApiKey');
    } catch (_) {
      // Ignore DB initialization hiccups
    }

    const apiKey = (settings?.customApiKey || env.ai.apiKey || process.env.OPENROUTER_API_KEY || '').trim();
    const baseUrl = aiConfig.openrouterBaseUrl || 'https://openrouter.ai/api/v1';

    return { apiKey, baseUrl, settings };
  }

  /**
   * Clean, extract and parse JSON from raw LLM output
   */
  static extractAndParseJSON(rawContent) {
    if (!rawContent || typeof rawContent !== 'string') {
      throw new Error('محتوى الرد من النموذج فارغ');
    }

    let str = rawContent.trim();

    // Strip markdown code fences if present
    if (str.startsWith('```json')) {
      str = str.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
    } else if (str.startsWith('```')) {
      str = str.replace(/^```\s*/i, '').replace(/\s*```$/i, '');
    }

    // Extract JSON substring within first '{' and last '}'
    const firstBrace = str.indexOf('{');
    const lastBrace = str.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace >= firstBrace) {
      str = str.substring(firstBrace, lastBrace + 1);
    }

    try {
      return JSON.parse(str);
    } catch (parseErr) {
      // Fallback: heuristic extraction if LLM emitted broken JSON or free text
      return ShamelaService.heuristicParse(rawContent);
    }
  }

  /**
   * Resilient fallback parser if standard JSON.parse fails
   */
  static heuristicParse(text) {
    const contentMatch = text.match(/(?:content|المتن|نص المسألة|المحتوى)\s*["':]+\s*([^"\n\r].*?)(?=(?:"source|المصدر|المرجع|"keyPoints|النقاط|$))/si);
    const sourceMatch = text.match(/(?:source|المصدر|المرجع|التوثيق)\s*["':]+\s*([^"\n\r].*?)(?=(?:"fullText|"keyPoints|النقاط|$))/si);
    const keyPointsMatch = text.match(/(?:keyPoints|النقاط الرئيسية|أهم النقاط)\s*["':]+([^\]}]+)/si);

    const content = contentMatch ? contentMatch[1].replace(/["\\,]/g, '').trim() : text.trim();
    const source = sourceMatch ? sourceMatch[1].replace(/["\\,]/g, '').trim() : 'المكتبة الشاملة - المراجع الفقهية والتراثية';

    return {
      content: content || 'تعذر استخراج المتن بشكل منظم.',
      source: source,
      fullTextWithFootnote: `${content}\n\n[1] ${source}`,
      keyPoints: keyPointsMatch
        ? keyPointsMatch[1].split(/[\n,]+/).map(s => s.replace(/[-*•\d.":\\[\]]/g, '').trim()).filter(Boolean).slice(0, 3)
        : ['تحرير المسألة العلمية', 'بيان الأدلة والمأخذ', 'التوثيق من كتب المذهب'],
      suggestedBranches: []
    };
  }

  /**
   * Normalize and validate the structured response
   */
  static normalizeResponse(parsed) {
    const content = (parsed.content || parsed.text || parsed.answer || '').trim();
    const source = (parsed.source || parsed.reference || parsed.citation || 'المكتبة الشاملة').trim();

    let fullTextWithFootnote = (parsed.fullTextWithFootnote || parsed.full_text_with_footnote || '').trim();
    if (!fullTextWithFootnote && content) {
      fullTextWithFootnote = `${content} [1]\n\n[1] ${source}`;
    }

    let keyPoints = parsed.keyPoints || parsed.key_points || parsed.summary || [];
    if (typeof keyPoints === 'string') {
      keyPoints = keyPoints.split(/\n+/).map(s => s.replace(/^[-*•\d.]+\s*/, '').trim()).filter(Boolean);
    } else if (!Array.isArray(keyPoints)) {
      keyPoints = [];
    }

    let suggestedBranches = parsed.suggestedBranches || parsed.suggested_branches || parsed.branches || [];
    if (typeof suggestedBranches === 'string') {
      suggestedBranches = suggestedBranches.split(/\n+/).map(s => s.replace(/^[-*•\d.]+\s*/, '').trim()).filter(Boolean);
    } else if (!Array.isArray(suggestedBranches)) {
      suggestedBranches = [];
    }

    const payload = {
      content,
      source,
      fullTextWithFootnote,
      keyPoints: keyPoints.slice(0, 5),
      suggestedBranches: suggestedBranches.slice(0, 5)
    };

    // Validate with Zod schema if possible
    try {
      return shamelaResponseSchema.parse(payload);
    } catch (_) {
      return payload;
    }
  }

  /**
   * Build academic user prompt based on query and context
   */
  static buildUserPrompt({ query, context }) {
    let prompt = `السؤال أو المسألة المراد استخراجها وبحثها من المكتبة الشاملة:\n"${query}"\n`;

    if (context) {
      prompt += `\nالسياق الأكاديمي للبحث والمطلب:\n`;
      if (typeof context === 'string') {
        prompt += `${context.trim()}\n`;
      } else if (typeof context === 'object') {
        if (context.researchTitle) prompt += `- عنوان البحث العام: ${context.researchTitle}\n`;
        if (context.currentTopic) prompt += `- عنوان المطلب / الفرع الحالي: ${context.currentTopic}\n`;
        if (context.field) prompt += `- التخصص / المجال العلمي: ${context.field}\n`;
        if (context.existingText) prompt += `- النص المكتوب حالياً في المطلب: ${String(context.existingText).substring(0, 400)}...\n`;
      }
    }

    prompt += `\nالمطلوب:\nحرر المسألة تحريراً أكاديمياً رصيناً، وأخرج النتيجة بصيغة JSON حصراً متضمنة الحقول: content, source, fullTextWithFootnote, keyPoints, suggestedBranches.`;
    return prompt;
  }

  /**
   * Query Maktaba Shamela AI Assistant with multi-model fallback and rate limit handling
   * 
   * @param {Object} options
   * @param {string} options.query - The academic query or Islamic jurisprudence topic
   * @param {string|Object} [options.context] - Research context or current topic information
   * @param {string} [options.model] - Specific model requested by user
   * @param {string} [options.userId] - Current authenticated user ID
   * @param {string} [options.researchId] - Optional current research ID
   * @returns {Promise<Object>} Formatted Shamela research excerpt and metadata
   */
  static async queryShamela({ query, context, model, userId, researchId }) {
    const startTime = Date.now();
    let status = 'success';
    let errorMessage = null;
    let successfulModel = null;
    let attemptsCount = 0;
    const errorsList = [];

    if (!query || typeof query !== 'string' || !query.trim()) {
      throw new Error('يرجى تقديم سؤال أو مسألة صالحة للبحث في المكتبة الشاملة');
    }

    const { apiKey, baseUrl } = await this.getApiCredentials();
    if (!apiKey || apiKey === 'your_api_key_here') {
      const err = new Error('مفتاح خدمة الذكاء الاصطناعي (OpenRouter API Key) غير مهيأ. يرجى تهيئته في إعدادات المنصة أو ملف البيئة.');
      err.code = 'OPENROUTER_API_KEY_NOT_CONFIGURED';
      err.statusCode = 503;
      throw err;
    }

const MODEL_ALIASES = {
  'gemini-2.0-flash': 'google/gemini-2.0-flash-exp:free',
  'gemini-2.0-flash-exp': 'google/gemini-2.0-flash-exp:free',
  'gemini-flash': 'google/gemini-flash-1.5-8b:free',
  'llama-3.3-70b': 'meta-llama/llama-3.3-70b-instruct:free',
  'qwen-2.5-72b': 'qwen/qwen-2.5-72b-instruct:free',
  'nemotron-70b': 'nvidia/llama-3.1-nemotron-70b-instruct:free',
  'llama-3.1-nemotron-70b': 'nvidia/llama-3.1-nemotron-70b-instruct:free'
};

    // Prepare prioritized candidate models: user-specified model first, followed by defaults
    const resolvedModel = model ? (MODEL_ALIASES[model.trim().toLowerCase()] || model.trim()) : null;
    const candidateModels = [
      ...(resolvedModel ? [resolvedModel] : []),
      ...DEFAULT_SHAMELA_MODELS
    ].filter((m, idx, arr) => m && arr.indexOf(m) === idx);

    const userPrompt = this.buildUserPrompt({ query, context });
    const messages = [
      { role: 'system', content: SHAMELA_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt }
    ];

    let result = null;

    for (const currentModel of candidateModels) {
      attemptsCount++;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 35000); // 35 seconds per candidate

        let requestBody = {
          model: currentModel,
          messages,
          temperature: 0.15,
          response_format: { type: 'json_object' }
        };

        let response = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': env.frontendUrl || 'https://baxthifududeye.online',
            'X-Title': 'Maktaba Shamela AI Assistant'
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        // If model rejects response_format (e.g. 400 Bad Request mentioning json_object), retry without it
        if (!response.ok && response.status === 400) {
          const errBody = await response.text();
          if (errBody.includes('response_format') || errBody.includes('json_object')) {
            delete requestBody.response_format;
            const retryController = new AbortController();
            const retryTimeout = setTimeout(() => retryController.abort(), 35000);
            response = await fetch(`${baseUrl}/chat/completions`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': env.frontendUrl || 'https://baxthifududeye.online',
                'X-Title': 'Maktaba Shamela AI Assistant'
              },
              body: JSON.stringify(requestBody),
              signal: retryController.signal
            });
            clearTimeout(retryTimeout);
          } else {
            throw new Error(`OpenRouter (${currentModel}) 400: ${errBody.substring(0, 200)}`);
          }
        }

        // If unauthorized (401 or 403), stop fallback loop immediately
        if (response.status === 401 || response.status === 403) {
          const errText = await response.text();
          const authErr = new Error(`مفتاح OpenRouter غير صالح أو غير مصرح به (${response.status}): ${errText}`);
          authErr.code = 'AI_AUTH_ERROR';
          authErr.statusCode = 401;
          throw authErr;
        }

        // Rate limit (429) or Server error (500/502/503/504) -> Fallback to next model
        if (!response.ok) {
          const errorText = await response.text();
          errorsList.push(`[${currentModel}] HTTP ${response.status}: ${errorText.substring(0, 150)}`);
          console.warn(`[ShamelaService] Model ${currentModel} returned HTTP ${response.status}. Attempting fallback...`);
          continue;
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        if (!content || !content.trim()) {
          errorsList.push(`[${currentModel}] Empty content in response`);
          continue;
        }

        const parsed = this.extractAndParseJSON(content);
        const normalized = this.normalizeResponse(parsed);

        if (!normalized.content || normalized.content.length < 5) {
          errorsList.push(`[${currentModel}] Extracted content was insufficient`);
          continue;
        }

        successfulModel = currentModel;
        result = {
          ...normalized,
          meta: {
            model: successfulModel,
            durationMs: Date.now() - startTime,
            attemptsCount
          }
        };

        // Successfully got result, break out of loop
        break;
      } catch (err) {
        if (err.code === 'AI_AUTH_ERROR' || err.statusCode === 401) {
          status = 'error';
          errorMessage = err.message;
          throw err;
        }

        const isTimeout = err.name === 'AbortError' || err.name === 'TimeoutError';
        const msg = isTimeout ? `Timeout after 35s` : err.message;
        errorsList.push(`[${currentModel}] ${msg}`);
        console.warn(`[ShamelaService] Error with ${currentModel}: ${msg}. Trying next candidate...`);
      }
    }

    const durationMs = Date.now() - startTime;

    if (!result) {
      status = 'error';
      errorMessage = errorsList.join(' | ') || 'All candidate models failed';
      const finalError = new Error(
        'تعذر الوصول إلى نماذج الذكاء الاصطناعي حالياً بسبب ضغط الاستخدام على النماذج المجانية. يرجى المحاولة بعد لحظات، أو تجربة نموذج آخر.'
      );
      finalError.code = 'ALL_AI_MODELS_UNAVAILABLE';
      finalError.statusCode = 503;
      finalError.details = errorsList;

      // Log failure in background
      try {
        await AILog.create({
          userId,
          researchId,
          provider: 'openrouter',
          model: candidateModels[0] || 'openrouter-free',
          task: 'shamela_query',
          promptSummary: `Query: ${query.substring(0, 100)}`,
          durationMs,
          status,
          errorMessage
        });
      } catch (logErr) {
        console.warn('[ShamelaService] Failed to write AILog error:', logErr.message);
      }

      throw finalError;
    }

    // Log success in background
    try {
      await AILog.create({
        userId,
        researchId,
        provider: 'openrouter',
        model: successfulModel,
        task: 'shamela_query',
        promptSummary: `Query: ${query.substring(0, 100)}`,
        durationMs,
        status: 'success',
        errorMessage: null
      });
    } catch (logErr) {
      console.warn('[ShamelaService] Failed to write AILog success:', logErr.message);
    }

    return result;
  }
}

module.exports = ShamelaService;
