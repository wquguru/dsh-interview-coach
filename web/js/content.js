/* content.js — 静态内容层：选项、离线题库、演示题目与示例反馈、必背表达
   所有数据都是纯静态常量，不涉及任何网络请求。 */
window.CONTENT = (function () {
  'use strict';

  const ROLES = [
    { id: 'frontend', zh: '前端', en: 'Frontend Engineer' },
    { id: 'backend', zh: '后端', en: 'Backend Engineer' },
    { id: 'fullstack', zh: '全栈', en: 'Full-Stack Engineer' },
    { id: 'ai', zh: 'AI 工程', en: 'AI / ML Engineer' },
    { id: 'data', zh: '数据', en: 'Data Engineer' }
  ];

  const LEVELS = [
    { id: 'junior', zh: '初级', en: 'junior' },
    { id: 'mid', zh: '中级', en: 'mid-level' },
    { id: 'senior', zh: '高级', en: 'senior' }
  ];

  const COUNTS = [3, 5, 8];

  const TYPE_LABEL = {
    intro: '自我介绍',
    technical: '技术问答',
    system_design: '系统设计',
    behavioral: '行为面试 · STAR'
  };

  const ROLE_BY_ID = ROLES.reduce((m, r) => (m[r.id] = r, m), {});
  const LEVEL_BY_ID = LEVELS.reduce((m, l) => (m[l.id] = l, m), {});

  /* ---------------- 离线题库（无 Key 时用于兜底 / AI 失败时降级） ---------------- */

  const ROLE_BANK = {
    frontend: {
      junior: [
        'What is the difference between let, const and var in JavaScript?',
        'How do you make a page look right on a phone screen? What CSS do you use?',
        'Can you explain what the DOM is, and how you change it from JavaScript?'
      ],
      mid: [
        'How does the event loop work in JavaScript, and why does it matter in a real application?',
        'When would you choose React over plain DOM APIs, and what does React cost you?',
        'A page takes four seconds to load. Walk me through how you would make it faster.'
      ],
      senior: [
        'How would you structure the frontend of a dashboard that a hundred engineers contribute to?',
        'How do you decide what to render on the server and what to render in the browser?',
        'Tell me about a rendering or state management decision you made that you would now reverse.'
      ]
    },
    backend: {
      junior: [
        'What happens on the server between receiving a request and sending a response?',
        'How does a database index help you, and when does it not help?',
        'How do you handle errors in an API so the client knows what went wrong?'
      ],
      mid: [
        'How would you keep two services consistent when one of them is down for a few seconds?',
        'How do you find and fix a slow query in production?',
        'How would you design a payment endpoint that is safe to retry?'
      ],
      senior: [
        'You need to break a monolith into services. What do you split first, and how do you keep the data consistent?',
        'How would you design a rate limiter for a public API with ten thousand clients?',
        'How do you decide between strong and eventual consistency for a given feature?'
      ]
    },
    fullstack: {
      junior: [
        'What is the difference between client-side rendering and server-side rendering, in your own words?',
        'Walk me through what happens between a form submit in the browser and a row in the database.',
        'How do you handle user login in a simple web application?'
      ],
      mid: [
        'How do you split work between frontend and backend so the two sides do not block each other?',
        'One feature is slow end to end. How do you find out which half is at fault?',
        'How would you design the API for a notification feature that has to reach web and mobile?'
      ],
      senior: [
        'How would you design a multi-tenant SaaS product if you had one quarter and four engineers?',
        'How do you keep a large codebase safe to change while the team keeps growing?',
        'How do you decide whether a new feature belongs in the client, the server, or a background job?'
      ]
    },
    ai: {
      junior: [
        'What is the difference between fine-tuning a model and prompting a model?',
        'How do you judge whether a model answer is good?',
        'What is a token, and why does the context window matter?'
      ],
      mid: [
        'How would you build retrieval-augmented question answering over internal documents?',
        'A model looks accurate offline but does badly in production. How do you debug that?',
        'How do you control cost and latency for an LLM feature at scale?'
      ],
      senior: [
        'How would you evaluate an LLM feature well enough to ship it to a million users?',
        'How do you choose between RAG, fine-tuning, and a bigger model for a given problem?',
        'How do you keep prompts, data and evaluation in sync as all three keep changing?'
      ]
    },
    data: {
      junior: [
        'How would you explain the difference between a data lake and a data warehouse?',
        'What do you check before you trust a table someone handed you?',
        'How do you write a SQL query for the second highest salary in a table?'
      ],
      mid: [
        'How would you design a pipeline for events that arrive late and out of order?',
        'How do you keep a daily report trustworthy when the source schema keeps changing?',
        'A dashboard number disagrees with the finance team. How do you investigate?'
      ],
      senior: [
        'How would you design a company-wide metrics layer and the pipeline behind it?',
        'How do you decide between streaming and batch for a given dataset?',
        'How do you stop data quality from degrading as more teams write to the warehouse?'
      ]
    }
  };

  const INTRO_POOL = [
    'Let us start with an easy one: introduce yourself, and tell me what you are working on right now.',
    'Give me your two-minute introduction: your background, your current work, and why this role.',
    'Walk me through the last two years. What did you build, and what changed in how you work?'
  ];

  const BEHAVIORAL_POOL = [
    'Tell me about a time you had to disagree with a technical decision. How did it end?',
    'Describe a project that slipped or failed. What was your part in it?',
    'Tell me about a time you had to learn something quickly to finish a task.',
    'Tell me about a time you got tough feedback on your work. What did you do with it?',
    'Describe a time you had to explain a technical trade-off to someone non-technical.',
    'Tell me about a time you took ownership of something nobody assigned to you.'
  ];

  const SYS_POOL = {
    junior: [
      'Design a simple to-do app used by a few thousand people. What are the main parts?',
      'Design a file upload feature for a web app. What goes wrong when the file is large?',
      'Design a like counter for a blog. Where does the number live, and when does it update?'
    ],
    mid: [
      'Design a notification service that sends both email and push. What are the components, and where does it break?',
      'Design a URL shortener that has to survive a million redirects a day. What are the parts?',
      'Design a feature that lets users search their own uploaded documents. Where does it get slow?'
    ],
    senior: [
      'Design a read-heavy service that handles ten thousand requests per second under a hundred milliseconds. What are the trade-offs?',
      'Design a multi-region checkout flow. What do you keep strongly consistent, and what can drift?',
      'Design a data export pipeline for customers with millions of rows. Where are the failure modes?'
    ]
  };

  const FILLER_POOL = [
    'How do you tell whether a bug is yours or a bug in a library you depend on?',
    'What does a good code review look like to you?',
    'How do you decide what to test and what to leave untested?',
    'How do you keep up with new technology without burning out?'
  ];

  /* ---------------- 必背表达（复盘报告兜底用） ---------------- */

  const PHRASES = [
    { en: 'Let me walk you through it.', zh: '我带你过一遍。', why: '讲解设计或流程时的开场句，比 "I will explain" 自然。' },
    { en: 'The trade-off here is consistency over latency.', zh: '这里的取舍是优先一致性、牺牲延迟。', why: '系统设计题几乎必用，一句话展示判断力。' },
    { en: 'I would start by X, and then move on to Y.', zh: '我会先做 X，然后再做 Y。', why: '结构化回答的骨架，避免答案散掉。' },
    { en: 'Off the top of my head it is X, but let me think it through.', zh: '我一下想到的是 X，让我想想。', why: '需要思考时间时最体面的说法。' },
    { en: 'I am not sure about that one, but here is how I would find out.', zh: '这个我不确定，但我会这样去查。', why: '不会答时的正确姿势：给方法而不是硬编。' },
    { en: 'To give you a concrete example, ...', zh: '举个具体例子……', why: '把空泛的行为面试答案落到 STAR 上。' },
    { en: 'The thing I would watch out for is ...', zh: '我会重点留意的是……', why: '主动指出风险，显得有 owner 意识。' },
    { en: 'We shipped it behind a feature flag and rolled it out to five percent first.', zh: '我们用功能开关上线，先放 5% 流量。', why: '工程化表达，比 "we tested it" 有分量。' },
    { en: 'In hindsight, I would have raised it earlier.', zh: '事后看，我会更早提出来。', why: '反思题加分句，展示自我修正。' },
    { en: 'Could you say a bit more about the scale you have in mind?', zh: '能再说明一下你设想的规模吗？', why: '主动澄清需求，面试里是加分行为。' }
  ];

  /* ---------------- 演示模式：3 道题 + 写好的示例反馈 ---------------- */

  const DEMO_PLAN = [
    {
      type: 'intro',
      question: 'Let us start with an easy one: introduce yourself, and tell me what you are working on right now.',
      demoAnswer: 'Sure. I am a backend developer for about four years, mostly work on payment systems. Right now my team maintain a settlement service, about two million orders per day. My main duty is keep the service stable and make the reconciliation more faster. Before this I worked in a small company, I built the first version of order system, so I learn many things from database design to deployment.',
      feedback: {
        fluency: 6,
        expression: 5,
        grammar: [
          { original: 'I am a backend developer for about four years', correction: 'I have been a backend developer for about four years', tag: '时态', note: 'for + 时间段要用完成时。' },
          { original: 'my team maintain a settlement service', correction: 'my team maintains a settlement service', tag: '主谓一致', note: 'team 作整体时谓语用单数。' },
          { original: 'My main duty is keep the service stable', correction: 'My main job is to keep the service stable', tag: '句子结构', note: 'be 动词后不能直接接动词原形。' },
          { original: 'make the reconciliation more faster', correction: 'make reconciliation faster', tag: '用词', note: 'faster 已是比较级，不能再加 more。' },
          { original: 'the first version of order system', correction: 'the first version of the order system', tag: '冠词', note: '特指的系统要加 the。' },
          { original: 'so I learn many things', correction: 'so I learned a lot', tag: '时态', note: '描述过去经历用过去时。' }
        ],
        upgrades: [
          { from: 'My main duty is keep the service stable', to: 'My day-to-day is keeping the service stable' },
          { from: 'about two million orders per day', to: 'around two million orders a day, which is where most of the load comes from' },
          { from: 'I learn many things from database design to deployment', to: 'I owned everything from schema design through to deploys' }
        ],
        coverage: [
          { point: '身份与年限（4 年后端）', hit: true },
          { point: '当前项目与量级（结算服务 / 200 万单）', hit: true },
          { point: '个人贡献 vs 团队贡献的区分', hit: false },
          { point: '与目标岗位的关联（为什么来面这个岗）', hit: false },
          { point: '结果与影响（可量化的产出）', hit: false }
        ],
        summary: '开场信息密度不错，「200 万单/天」这种量级是最容易让面试官记住的东西，一定要保留。问题在于前两句就各有一个语法错误，而且都是句首位置，第一印象会被拉低。建议固定成三段结构：我是谁 → 我在做什么（带数字）→ 我想去哪，最后一段补上你和这个岗位的连接。',
        reference: 'Sure, thanks for having me. I have been a backend engineer for about four years, mostly on payments. Right now I work on a settlement service that handles around two million orders a day, so most of my time goes into keeping it stable and making reconciliation faster — that job used to take six hours and now it finishes in about forty minutes. Before that I was at a much smaller company, where I built the first version of their order system and owned everything from schema design through to deploys. That is why this role interests me: I want to work on payment systems at a much larger scale, with a team that reviews design properly.'
      },
      demoFollowup: 'Could you be a bit more specific about your own contribution there, rather than the team as a whole?'
    },
    {
      type: 'technical',
      question: 'How would you explain the event loop in JavaScript to a backend engineer?',
      demoAnswer: 'The event loop is a mechanism that JavaScript use to handle asynchronous. JavaScript is single thread, so it can only do one thing at a time. When you call setTimeout, the callback is not run immediately, it is put in the task queue. The event loop check the queue and run the callback when the call stack is empty. That is why a long loop can block everything. I meet this problem in my project, the page freeze for two seconds.',
      feedback: {
        fluency: 7,
        expression: 6,
        grammar: [
          { original: 'a mechanism that JavaScript use to handle asynchronous', correction: 'the mechanism JavaScript uses to handle asynchronous work', tag: '主谓一致', note: '第三称单数加 s；asynchronous 后面缺名词。' },
          { original: 'JavaScript is single thread', correction: 'JavaScript is single-threaded', tag: '词性', note: '作表语用形容词形式。' },
          { original: 'The event loop check the queue and run the callback', correction: 'The event loop checks the queue and runs the callback', tag: '主谓一致', note: '两个谓语都要加 s。' },
          { original: 'I meet this problem in my project', correction: 'I ran into this problem in my project', tag: '用词', note: '「遇到问题」用 run into / hit，不用 meet。' },
          { original: 'the page freeze for two seconds', correction: 'the page froze for two seconds', tag: '时态', note: '叙述已发生的事用过去时。' }
        ],
        upgrades: [
          { from: 'JavaScript can only do one thing at a time', to: 'JavaScript has a single call stack, so it does exactly one thing at a time' },
          { from: 'it is put in the task queue', to: 'it gets queued as a task and waits its turn' },
          { from: 'I meet this problem in my project', to: 'this bit me in production once' }
        ],
        coverage: [
          { point: '单线程 / 调用栈的解释', hit: true },
          { point: '任务队列与回调排队', hit: true },
          { point: '事件循环的调度时机（什么时候取任务）', hit: true },
          { point: '宏任务与微任务的优先级（Promise）', hit: false },
          { point: '具体阻塞案例与修法', hit: true }
        ],
        summary: '结构是对的：先讲单线程，再讲队列，最后落到你遇到的阻塞，这条叙事线面试官能跟上。缺的是微任务这一层——现在几乎所有 JS 异步问题都和 Promise 有关，答不到会显得只懂一半。另外「single thread」「more faster」这类小错不影响理解，但连读时会暴露临场紧张，建议把定义句背成肌肉记忆。',
        reference: 'Think of JavaScript as a single person taking orders at a counter. Everything the person does runs on one call stack, so it can only handle one item at a time. When something slow but non-blocking shows up — a timer, a network response — it does not wait there; it parks the callback in a queue and moves on. The event loop is the rule that says: whenever the stack is empty, take the next task from the queue and run it. One detail I would add for a backend person is that there are two queues: promise callbacks are microtasks and always run before the next timer or I/O task, which is why a promise chain can starve rendering. This is exactly what bit me in production — a long synchronous loop froze the page for two seconds, and the fix was to chunk it into smaller tasks.'
      },
      demoFollowup: 'You mentioned the page froze for two seconds. What was actually blocking it, and what did you change?'
    },
    {
      type: 'behavioral',
      question: 'Tell me about a time you had to push back on a technical decision. Walk me through the situation and what you did.',
      demoAnswer: 'In my last company, my leader decided to use microservice for a new feature, but I think it is too complicated for only three developers. I tell him we cannot maintain so many services, but he did not agree. So I write a document to compare the cost, I show that we need two more weeks for deployment and monitoring. Finally we choose to start with a monolith and split it later. The feature launch on time and we save a lot of time.',
      feedback: {
        fluency: 7,
        expression: 7,
        grammar: [
          { original: 'my leader decided to use microservice', correction: 'my manager decided to use microservices', tag: '单复数', note: '可数名词要么加冠词要么用复数。' },
          { original: 'I think it is too complicated', correction: 'I thought it was too complicated', tag: '时态', note: '讲述过去的事，主句从句都要过去时。' },
          { original: 'I tell him we cannot maintain so many services', correction: 'I told him we could not maintain that many services', tag: '时态', note: '同上，注意时态一致。' },
          { original: 'So I write a document to compare the cost', correction: 'So I wrote a one-pager comparing the two options', tag: '时态', note: '过去事件用过去时；a document to compare 略显中式。' },
          { original: 'The feature launch on time', correction: 'The feature shipped on time', tag: '词性', note: 'launch 这里是动词，作谓语要变位；shipped 更口语。' },
          { original: 'we save a lot of time', correction: 'we saved a lot of time', tag: '时态', note: '结尾要回到过去时。' }
        ],
        upgrades: [
          { from: 'I tell him we cannot maintain so many services', to: 'I raised it with him directly: three people cannot own that many services' },
          { from: 'So I write a document to compare the cost', to: 'So I wrote a one-pager that put the operational cost side by side' },
          { from: 'Finally we choose to start with a monolith', to: 'We landed on starting with a monolith and splitting it later' }
        ],
        coverage: [
          { point: 'Situation：背景与冲突', hit: true },
          { point: 'Task：你的判断依据', hit: true },
          { point: 'Action：具体做了什么、怎么沟通', hit: true },
          { point: 'Result：结果与影响（可量化）', hit: true },
          { point: '反思：事后你改变了什么做法', hit: false }
        ],
        summary: '这是本轮最好的一题：有分歧、有动作、有结果，还给了「省了两周」这种可量化的落点，STAR 四段齐全。两个提升点：一是把所有动词时态统一到过去时，现在时一多，故事就散；二是结尾补一句反思，比如「后来我改成在方案评审前先私下对齐」，这是高级岗最看重的一层。',
        reference: 'At my last company we were about to build a new feature as three microservices, and I thought that was the wrong call for a team of three. I did not just say no in the meeting. I asked my manager for twenty minutes, and I brought a one-pager: the deployment setup, the monitoring, the on-call rotation, all of it side by side with a single service plus a clear module boundary. My argument was that the split would cost us about two extra weeks before the first line of product value, and we would be carrying three deploys with three people. He pushed back at first because he wanted the architecture to be ready for growth, so we agreed on a middle path: build it as one service with the boundaries already drawn, and split the busiest module first when traffic justified it. We shipped on time, and eight months later we did split that one module — which took four days, not four weeks, because the boundary was already there. In hindsight I would have raised it before the design was announced, not after.'
      },
      demoFollowup: 'What would you do differently if your manager had said no to the document altogether?'
    }
  ];

  /* ---------------- 计划生成（离线兜底） ---------------- */

  function pick(arr, i) { return arr[i % arr.length]; }

  function typeSequence(count, level) {
    const base = level === 'junior'
      ? ['intro', 'technical', 'behavioral', 'technical', 'technical', 'behavioral', 'technical', 'behavioral']
      : ['intro', 'technical', 'technical', 'system_design', 'technical', 'behavioral', 'system_design', 'behavioral'];
    const seq = base.slice(0, Math.max(1, count));
    while (seq.length < count) seq.push(level === 'junior' ? 'technical' : 'behavioral');
    return seq;
  }

  function offlinePlan(roleId, levelId, count) {
    const tech = (ROLE_BANK[roleId] || ROLE_BANK.backend)[levelId] || ROLE_BANK.backend.mid;
    const seq = typeSequence(count, levelId);
    let ti = 0, bi = 0, si = 0, ii = 0, fi = 0;
    return seq.map(function (type) {
      let q;
      if (type === 'intro') q = pick(INTRO_POOL, ii++);
      else if (type === 'system_design') q = pick(SYS_POOL[levelId] || SYS_POOL.mid, si++);
      else if (type === 'behavioral') q = pick(BEHAVIORAL_POOL, bi++);
      else {
        q = ti < tech.length ? tech[ti++] : pick(FILLER_POOL, fi++);
      }
      return { type: type, question: q, focus: '' };
    });
  }

  return {
    ROLES: ROLES, LEVELS: LEVELS, COUNTS: COUNTS, TYPE_LABEL: TYPE_LABEL,
    ROLE_BY_ID: ROLE_BY_ID, LEVEL_BY_ID: LEVEL_BY_ID,
    PHRASES: PHRASES, DEMO_PLAN: DEMO_PLAN,
    ROLE_BANK: ROLE_BANK,
    offlinePlan: offlinePlan
  };
})();
