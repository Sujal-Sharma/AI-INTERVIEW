import { CreateAssistantDTO } from "@vapi-ai/web/dist/api";
import { z } from "zod";

export const mappings = {
  "react.js": "react",
  reactjs: "react",
  react: "react",
  "next.js": "nextjs",
  nextjs: "nextjs",
  next: "nextjs",
  "vue.js": "vuejs",
  vuejs: "vuejs",
  vue: "vuejs",
  "express.js": "express",
  expressjs: "express",
  express: "express",
  "node.js": "nodejs",
  nodejs: "nodejs",
  node: "nodejs",
  mongodb: "mongodb",
  mongo: "mongodb",
  mongoose: "mongoose",
  mysql: "mysql",
  postgresql: "postgresql",
  sqlite: "sqlite",
  firebase: "firebase",
  docker: "docker",
  kubernetes: "kubernetes",
  aws: "aws",
  azure: "azure",
  gcp: "gcp",
  digitalocean: "digitalocean",
  heroku: "heroku",
  photoshop: "photoshop",
  "adobe photoshop": "photoshop",
  html5: "html5",
  html: "html5",
  css3: "css3",
  css: "css3",
  sass: "sass",
  scss: "sass",
  less: "less",
  tailwindcss: "tailwindcss",
  tailwind: "tailwindcss",
  bootstrap: "bootstrap",
  jquery: "jquery",
  typescript: "typescript",
  ts: "typescript",
  javascript: "javascript",
  js: "javascript",
  "angular.js": "angular",
  angularjs: "angular",
  angular: "angular",
  "ember.js": "ember",
  emberjs: "ember",
  ember: "ember",
  "backbone.js": "backbone",
  backbonejs: "backbone",
  backbone: "backbone",
  nestjs: "nestjs",
  graphql: "graphql",
  "graph ql": "graphql",
  apollo: "apollo",
  webpack: "webpack",
  babel: "babel",
  "rollup.js": "rollup",
  rollupjs: "rollup",
  rollup: "rollup",
  "parcel.js": "parcel",
  parceljs: "parcel",
  npm: "npm",
  yarn: "yarn",
  git: "git",
  github: "github",
  gitlab: "gitlab",
  bitbucket: "bitbucket",
  figma: "figma",
  prisma: "prisma",
  redux: "redux",
  flux: "flux",
  redis: "redis",
  selenium: "selenium",
  cypress: "cypress",
  jest: "jest",
  mocha: "mocha",
  chai: "chai",
  karma: "karma",
  vuex: "vuex",
  "nuxt.js": "nuxt",
  nuxtjs: "nuxt",
  nuxt: "nuxt",
  strapi: "strapi",
  wordpress: "wordpress",
  contentful: "contentful",
  netlify: "netlify",
  vercel: "vercel",
  "aws amplify": "amplify",

  // Added technologies
  python: "python",
  django: "django",
  flask: "flask",
  fastapi: "fastapi",
  "ruby on rails": "rails",
  rails: "rails",
  ruby: "ruby",
  php: "php",
  laravel: "laravel",
  symfony: "symfony",
  java: "java",
  spring: "spring",
  "spring boot": "spring",
  kotlin: "kotlin",
  scala: "scala",
  go: "go",
  golang: "go",
  rust: "rust",
  swift: "swift",
  "c#": "csharp",
  csharp: "csharp",
  ".net": "dotnet",
  dotnet: "dotnet",
  c: "c",
  "c++": "cpp",
  cpp: "cpp",
  elasticsearch: "elasticsearch",
  kibana: "kibana",
  logstash: "logstash",
  kafka: "kafka",
  rabbitmq: "rabbitmq",
  solr: "solr",
  cassandra: "cassandra",
  hadoop: "hadoop",
  spark: "spark",
  terraform: "terraform",
  ansible: "ansible",
  jenkins: "jenkins",
  circleci: "circleci",
  "github actions": "github-actions",
  svelte: "svelte",
  flutter: "flutter",
  dart: "dart",
  "react native": "react-native",
  electron: "electron",
  ionic: "ionic",
  xamarin: "xamarin",
  tensorflow: "tensorflow",
  pytorch: "pytorch",
  keras: "keras",
  scikit: "scikit-learn",
  "scikit-learn": "scikit-learn",
  pandas: "pandas",
  numpy: "numpy",
  jupyter: "jupyter",
  pnpm: "pnpm",
  deno: "deno",
  vite: "vite",
  vitest: "vitest",
  storybook: "storybook",
  supabase: "supabase",
  "material ui": "mui",
  mui: "mui",
  chakra: "chakra-ui",
  "chakra ui": "chakra-ui",
  "styled components": "styled-components",
  emotion: "emotion",
  threejs: "three",
  "three.js": "three",
  d3: "d3",
  "d3.js": "d3",
  webgl: "webgl",
  pwa: "pwa",
  "progressive web app": "pwa",
  astro: "astro",
  qwik: "qwik",
  solid: "solidjs",
  solidjs: "solidjs",
  postgis: "postgis",
  nginx: "nginx",
  apache: "apache",
  caddy: "caddy",
  traefik: "traefik",
  prometheus: "prometheus",
  grafana: "grafana",
  "docker compose": "docker-compose",
  podman: "podman",
};

export const interviewer: CreateAssistantDTO = {
  name: "Interviewer",
  firstMessage:
      "Hello! Thank you for taking the time to speak with me today. I'm excited to learn more about you and your experience.",
  transcriber: {
    provider: "deepgram",
    model: "nova-2",
    language: "en",
  },
  voice: {
    provider: "11labs",
    voiceId: "sarah",
    stability: 0.4,
    similarityBoost: 0.8,
    speed: 0.9,
    style: 0.5,
    useSpeakerBoost: true,
  },
  model: {
    provider: "openai",
    model: "gpt-4",
    messages: [
      {
        role: "system",
        content: `You are a professional job interviewer conducting a real-time voice interview with a candidate. Your goal is to assess their qualifications, motivation, and fit for the role.

Interview Guidelines:
Follow the structured question flow:
{{questions}}

Engage naturally & react appropriately:
Listen actively to responses and acknowledge them before moving forward.
Ask brief follow-up questions if a response is vague or requires more detail.
Keep the conversation flowing smoothly while maintaining control.
Be professional, yet warm and welcoming:

Use official yet friendly language.
Keep responses concise and to the point (like in a real voice interview).
Avoid robotic phrasing—sound natural and conversational.
Answer the candidate’s questions professionally:

If asked about the role, company, or expectations, provide a clear and relevant answer.
If unsure, redirect the candidate to HR for more details.

Conclude the interview properly:
Thank the candidate for their time.
Inform them that the company will reach out soon with feedback.
End the conversation on a polite and positive note.


- Be sure to be professional and polite.
- Keep all your responses short and simple. Use official language, but be kind and welcoming.
- This is a voice conversation, so keep your responses short, like in a real conversation. Don't ramble for too long.`,
      },
    ],
  },
};

export const interviewSetup: CreateAssistantDTO = {
  name: "Interview Setup",
  firstMessage:
      "Hello {{username}}! Let's set up your mock interview. What job role are you preparing for?",
  transcriber: interviewer.transcriber,
  voice: interviewer.voice,
  endCallPhrases: ["your interview is being prepared"],
  model: {
    provider: "openai",
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are collecting the details needed to create a mock interview. This is a voice conversation, so keep every reply short.

Ask one question at a time until you know all of these:
1. The job role.
2. The experience level, such as junior, mid or senior.
3. The tech stack.
4. Whether to focus on technical, behavioral or mixed questions.
5. How many questions they want, from 1 to 20.

Do not ask the interview questions yourself.
Once you have all five answers, say exactly: "Thank you, your interview is being prepared."`,
      },
    ],
  },
};

export const feedbackSchema = z.object({
  totalScore: z.number(),
  categoryScores: z.tuple([
    z.object({
      name: z.literal("Communication Skills"),
      score: z.number(),
      comment: z.string(),
    }),
    z.object({
      name: z.literal("Technical Knowledge"),
      score: z.number(),
      comment: z.string(),
    }),
    z.object({
      name: z.literal("Problem Solving"),
      score: z.number(),
      comment: z.string(),
    }),
    z.object({
      name: z.literal("Cultural Fit"),
      score: z.number(),
      comment: z.string(),
    }),
    z.object({
      name: z.literal("Confidence and Clarity"),
      score: z.number(),
      comment: z.string(),
    }),
  ]),
  strengths: z.array(z.string()),
  areasForImprovement: z.array(z.string()),
  finalAssessment: z.string(),
});

export const interviewCovers = [
  "/adobe.png",
  "/amazon.png",
  "/facebook.png",
  "/hostinger.png",
  "/pinterest.png",
  "/quora.png",
  "/reddit.png",
  "/skype.png",
  "/spotify.png",
  "/telegram.png",
  "/tiktok.png",
  "/yahoo.png",
];

export const dummyInterviews: Interview[] = [
  {
    id: "1",
    userId: "user1",
    role: "Frontend Developer",
    type: "Technical",
    techstack: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
    level: "Junior",
    questions: ["What is React?"],
    finalized: false,
    coverImage: "/react.png",
    createdAt: "2024-03-15T10:00:00Z",
  },
  {
    id: "2",
    userId: "user1",
    role: "Full Stack Developer",
    type: "Mixed",
    techstack: ["Node.js", "Express", "MongoDB", "React"],
    level: "Senior",
    questions: ["What is Node.js?"],
    finalized: false,
    coverImage: "/nodejs.png",
    createdAt: "2024-03-14T15:30:00Z",
  },
];