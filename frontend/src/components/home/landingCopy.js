// Landing page text. Arabic is the primary language; `en` and `so` follow the same shape.
const landingCopy = {
  ar: {
    nav: { features: 'المميزات', steps: 'خطوات العمل', about: 'من نحن', contact: 'تواصل معنا', login: 'تسجيل الدخول', dashboard: 'لوحة التحكم', admin: 'لوحة الإدارة', menu: 'القائمة', language: 'English' },
    hero: {
      eyebrow: 'للطلاب والباحثين',
      title: 'من الفكرة إلى بحث منسّق',
      accent: 'جاهز للتسليم',
      body: 'اكتب بحثك خطوة بخطوة، ونظّم فصوله وهوامشه ومراجعه، ثم صدّره بصيغة Word أو PDF.',
      start: 'ابدأ بحثاً جديداً',
      demo: 'شاهد كيف تعمل',
      points: ['البدء مجاني', 'تصدير Word و PDF', 'صفحات بقياس A4']
    },
    mock: {
      label: 'رسم توضيحي لمساحة كتابة البحث',
      outlineTitle: 'خطة البحث',
      outline: ['المقدمة', 'المبحث الأول', 'المطلب الأول', 'المطلب الثاني', 'الخاتمة'],
      heading: 'المطلب الأول: تعريف البحث العلمي',
      paragraphs: ['البحث العلمي دراسة منظمة تهدف إلى الوصول إلى معرفة موثوقة، وفق منهج واضح وخطوات محددة.', 'ويقوم على جمع المادة العلمية من مصادرها، ثم تحليلها ومناقشتها وعزو كل قول إلى قائله.'],
      footnote: 'مثال على هامش: اسم المؤلف، عنوان الكتاب، الجزء والصفحة.',
      exports: ['Word', 'PDF']
    },
    showcase: { title: 'هكذا يبدو بحثك', body: 'غلاف، ومتن بهوامشه، وفهرس موضوعات، على صفحات A4.', names: ['صفحة الغلاف', 'المتن والهوامش', 'فهرس الموضوعات'], university: 'اسم الجامعة', college: 'اسم الكلية', topic: 'عنوان البحث', by: 'إعداد الطالب', author: 'اسم الباحث', year: 'العام الجامعي', note: 'نماذج توضيحية' },
    features: {
      title: 'كل ما يحتاجه البحث في مكان واحد',
      body: 'ركّز على المادة العلمية، ودع التنسيق لمساحة العمل.',
      items: [
        ['هيكل واضح', 'رتّب المباحث والمطالب في خطة قابلة للتعديل في أي وقت.'],
        ['هوامش ومراجع', 'تبقى الهوامش مرتبطة بفقراتها، وتُجمع المصادر في قائمة مرتبة.'],
        ['المكتبة الشاملة', 'ابحث في كتب التراث من داخل مساحة الكتابة عبر مساعد الشاملة.'],
        ['معاينة وتصدير', 'راجع صفحات A4 قبل التسليم، ثم نزّل ملف Word أو PDF.']
      ]
    },
    steps: {
      title: 'رحلة أكاديمية ممتعة من الفكرة حتى المناقشة',
      subtitle: 'مسار ذكي يختصر عليك أسابيع من التنسيق المرهق في خطوات مترابطة وسلسة.',
      more: 'استكشف دليل الاستخدام الكامل',
      items: [
        ['١. هوية وغلاف جامعي فاخر', 'اختر إطار الصفحات الزخرفي، ارفع شعار جامعتك، وحدد الخط الأكاديمي المعتمد بلمسة واحدة.'],
        ['٢. بناء ذكي لخطة المباحث والمطالب', 'استخرج شجرة المباحث والمطالب والفروع تلقائياً من مقدمتك وعدّلها بحرية في أي لحظة.'],
        ['٣. تأصيل مباشر وهوامش مترابطة', 'استورد النصوص الموثقة من المكتبة الشاملة وأدرج الهوامش السفلية المرقمة آلياً في موضعها.'],
        ['٤. فهرس دقيق وتصدير PDF فوري', 'احصل على مراجع مرتبة أبجدياً وفهرس صفحات محسوب آلياً وملف A4 جاهز للطباعة في ثانية.']
      ]
    },
    cta: {
      eyebrow: 'مساحتك البحثية جاهزة الآن',
      title: 'اجعل بحثك القادم تحفة أكاديمية متقنة',
      body: 'انضم للباحثين وطلاب الجامعات الذين ينجزون أبحاثهم بتنسيق A4 قياسي من الجوال أو الحاسوب دون عناء.',
      button: 'أنشئ حسابك المجاني الآن',
      signedInButton: 'ابدأ بحثاً أكاديمياً جديداً',
      demoButton: 'شاهد الفيديو التوضيحي',
      perks: ['يعمل بسلاسة على الجوال والحاسوب', 'حفظ سحابي فوري لكل حرف', 'تصدير A4 PDF فائق السرعة']
    },
    contactSection: {
      title: 'تواصل مباشر مع فريق التأسيس',
      subtitle: 'للاستفسارات، الدعم الفني، أو الشراكات الأكاديمية',
      formLink: 'أرسل رسالة عبر نموذج التواصل',
      founders: [
        { role: 'المؤسس المشارك (Co-Founder)', phone: '+252618277158', email: 'abdikrimmireahmd@gmail.com' },
        { role: 'صاحب الفكرة والمؤسس (Founder & Idea)', phone: '+252610487294', email: 'hassanabdulahiahmed@gmail.com' }
      ]
    }
  },
  en: {
    nav: { features: 'Features', steps: 'How it works', about: 'About', contact: 'Contact', login: 'Sign in', dashboard: 'Dashboard', admin: 'Admin', menu: 'Menu', language: 'عربي' },
    hero: {
      eyebrow: 'For students and researchers',
      title: 'From first idea to a formatted paper,',
      accent: 'ready to submit',
      body: 'Write your research step by step, keep sections, footnotes and references in order, then export to Word or PDF.',
      start: 'Start a new research',
      demo: 'See how it works',
      points: ['Free to start', 'Word and PDF export', 'A4 pages']
    },
    mock: {
      label: 'Illustration of the research writing workspace',
      outlineTitle: 'Outline',
      outline: ['Introduction', 'Section one', 'Topic one', 'Topic two', 'Conclusion'],
      heading: 'Topic one: What is academic research?',
      paragraphs: ['Academic research is an organised study that aims at reliable knowledge, following a clear method and defined steps.', 'It gathers material from its sources, analyses and discusses it, and attributes every view to its author.'],
      footnote: 'Sample footnote: author, book title, volume and page.',
      exports: ['Word', 'PDF']
    },
    showcase: { title: 'This is how your paper looks', body: 'Cover, text with footnotes and table of contents, on A4 pages.', names: ['Cover page', 'Text and footnotes', 'Table of contents'], university: 'University name', college: 'Faculty name', topic: 'Research title', by: 'Prepared by', author: 'Researcher name', year: 'Academic year', note: 'Illustrative samples' },
    features: {
      title: 'Everything a paper needs, in one place',
      body: 'Concentrate on the material and let the workspace handle formatting.',
      items: [
        ['Clear structure', 'Arrange sections and topics in an outline you can change at any time.'],
        ['Footnotes and references', 'Footnotes stay with their paragraphs and sources are collected into one ordered list.'],
        ['Shamela library', 'Search classical sources from inside the editor with the Shamela assistant.'],
        ['Preview and export', 'Check the A4 pages, then download a Word or PDF file.']
      ]
    },
    steps: {
      title: 'An Enjoyable Scholarly Journey From Idea to Defense',
      subtitle: 'A guided workflow that turns weeks of tedious formatting into minutes of focused writing.',
      more: 'Explore the complete guide',
      items: [
        ['1. Royal University Cover', 'Pick an ornamental frame, upload your university crest, and set your academic font in seconds.'],
        ['2. Smart Outline Builder', 'Extract sections, topics, and branches automatically from your introduction and refine anytime.'],
        ['3. Verified Citations & Footnotes', 'Import classical Shamela passages and attach sequentially numbered footnotes effortlessly.'],
        ['4. Exact TOC & Sub-Second PDF', 'Get an alphabetical bibliography, auto-calculated page index, and print-ready A4 PDF instantly.']
      ]
    },
    cta: {
      eyebrow: 'Your Academic Studio Awaits',
      title: 'Turn Your Next Paper Into a Masterpiece',
      body: 'Write, cite, preview, and export university-standard A4 research seamlessly from your phone or laptop.',
      button: 'Create Free Account',
      signedInButton: 'Start New Research',
      demoButton: 'Watch Walkthrough',
      perks: ['Works on Mobile & Desktop', 'Instant Cloud Auto-Save', 'Sub-Second Vector PDF']
    },
    contactSection: {
      title: 'Direct Contact With the Founders',
      subtitle: 'Reach out anytime for support, feedback, or academic partnerships',
      formLink: 'Open Contact Form',
      founders: [
        { role: 'Co-Founder', phone: '+252618277158', email: 'abdikrimmireahmd@gmail.com' },
        { role: 'Founder & Idea Creator', phone: '+252610487294', email: 'hassanabdulahiahmed@gmail.com' }
      ]
    }
  },
  so: {
    nav: { features: 'Astaamaha', steps: 'Sida ay u shaqeyso', about: 'Nagu saabsan', contact: 'Nala soo xiriir', login: 'Gal', dashboard: 'Dashboard', admin: 'Maamulka', menu: 'Liiska', language: 'عربي' },
    hero: {
      eyebrow: 'Ardayda iyo cilmi-baarayaasha',
      title: 'Fikradda ilaa cilmi-baaris habaysan,',
      accent: 'diyaar u ah gudbinta',
      body: 'Cilmi-baaristaada tallaabo tallaabo u qor, habee qaybaha iyo tixraacyada, kadibna u dhoofi Word ama PDF.',
      start: 'Bilow cilmi-baaris',
      demo: 'Daawo sida ay u shaqeyso',
      points: ['Bilaash ku bilow', 'Word iyo PDF', 'Boggag A4']
    },
    mock: {
      label: 'Sawir muujinaya goobta qorista cilmi-baarista',
      outlineTitle: 'Qorshaha',
      outline: ['Hordhac', 'Qaybta koowaad', 'Mawduuca koowaad', 'Mawduuca labaad', 'Gunaanad'],
      heading: 'Mawduuca koowaad: Waa maxay cilmi-baaris?',
      paragraphs: ['Cilmi-baaristu waa daraasad habaysan oo lagu raadiyo aqoon lagu kalsoonaan karo.', 'Waxay xogta ka soo ururisaa ilaheeda, kadibna way falanqeysaa oo u tiirisaa qofkii yiri.'],
      footnote: 'Tusaale: qoraaga, magaca buugga, mujaladka iyo bogga.',
      exports: ['Word', 'PDF']
    },
    showcase: { title: 'Sidan ayay u ekaan doontaa', body: 'Jaldi, qoraal iyo footnotes, iyo tusmo, boggag A4 ah.', names: ['Bogga jaldiga', 'Qoraalka', 'Tusmada'], university: 'Magaca jaamacadda', college: 'Magaca kulliyadda', topic: 'Cinwaanka cilmi-baarista', by: 'Waxaa diyaariyey', author: 'Magaca cilmi-baaraha', year: 'Sanad dugsiyeedka', note: 'Tusaalooyin' },
    features: {
      title: 'Wax kasta oo cilmi-baaristu u baahan tahay',
      body: 'Diiradda saar maaddada, habaynta madasha u daa.',
      items: [
        ['Qaab cad', 'Qaybaha iyo mawduucyada ku habee qorshe aad beddeli karto.'],
        ['Footnotes iyo tixraacyo', 'Footnotes-ku waxay la joogaan baaragaraafyadooda, ilahana hal liis ayaa lagu ururiyaa.'],
        ['Maktabadda Shaamila', 'Ka raadi kutubta goobta qorista dhexdeeda.'],
        ['Hubin iyo dhoofin', 'Hubi boggaga A4, kadibna soo deji Word ama PDF.']
      ]
    },
    steps: {
      title: 'Socdaal Cilmiyeed Fudud oo Laga Bilaabo Fikradda Ilaa Gudbinta',
      subtitle: 'Jid casri ah oo kaa badbaadinaya toddobaadyo habayn adag ah.',
      more: 'Eeg faahfaahinta oo dhan',
      items: [
        ['1. Jaldi Jaamacadeed Qurux Badan', 'Dooro xuduudaha bogga, geli astaanta jaamacaddaada iyo farta rasmiga ah ilbiriqsiyo gudahood.'],
        ['2. Dhisme Qorshe Caqli Badan', 'Si toos ah uga soo saar qaybaha iyo mawduucyada hordhacaaga adigoo wax ka beddeli kara mar walba.'],
        ['3. Xigashada Shaamila & Footnotes', 'Ka soo qaado qoraallada sugan Maktabadda Shaamila oo ku xir footnotes si toos ah u tirsan.'],
        ['4. Tusmo Sax ah & PDF Degdeg ah', 'Hel tixraacyo habaysan, tusmo bogaggeedu xisaabsan yihiin, iyo A4 PDF ilbiriqsi ku soo degaya.']
      ]
    },
    cta: {
      eyebrow: 'Goobtaada Cilmi-baaristu Waa Diyaar',
      title: 'Ka Dhig Cilmi-baaristaada Xigta Mid Heer Sare ah',
      body: 'Ku qor, ku habee, oo kula soo deg A4 PDF nadiif ah moobaylkaaga ama kombiyuutarkaaga.',
      button: 'Sameyso Akoon Bilaash ah',
      signedInButton: 'Bilow Cilmi-baaris Cusub',
      demoButton: 'Daawo Sharaxaadda',
      perks: ['Moobayl & Kombiyuutar', 'Keydin Daruureed Toos ah', 'PDF ku Soo Dega 1 Ilbiriqsi']
    },
    contactSection: {
      title: 'Xiriirka Tooska ah ee Aasaasayaasha',
      subtitle: 'Nagala soo xiriir wixii talo, caawimaad, ama iskaashi jaamacadeed ah',
      formLink: 'Fariin Toos ah Dir',
      founders: [
        { role: 'Co-Founder', phone: '+252618277158', email: 'abdikrimmireahmd@gmail.com' },
        { role: 'Idea & Founder', phone: '+252610487294', email: 'hassanabdulahiahmed@gmail.com' }
      ]
    }
  }
};

export default landingCopy;
