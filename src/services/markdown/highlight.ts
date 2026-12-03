import Prism from 'prismjs'

type Loader = () => Promise<unknown>

/** Prism 核心自带的语言，无需加载 */
const builtin: Loader = () => Promise.resolve()

/** 语言包注册到全局 Prism 上，依赖的语言要先加载 */
const after =
  (deps: Loader[], load: Loader): Loader =>
  () =>
    Promise.all(deps.map((dep) => dep())).then(load)

const c: Loader = () => import('prismjs/components/prism-c.min')
const java: Loader = () => import('prismjs/components/prism-java.min')
const jsx: Loader = () => import('prismjs/components/prism-jsx.min')
const typescript: Loader = () => import('prismjs/components/prism-typescript.min')

/** 只保留常用语言，其余按纯文本显示；key 为 Prism 语言名 */
const loaders: Record<string, Loader> = {
  markup: builtin,
  css: builtin,
  clike: builtin,
  javascript: builtin,
  bash: () => import('prismjs/components/prism-bash.min'),
  c,
  cpp: after([c], () => import('prismjs/components/prism-cpp.min')),
  csharp: () => import('prismjs/components/prism-csharp.min'),
  dart: () => import('prismjs/components/prism-dart.min'),
  diff: () => import('prismjs/components/prism-diff.min'),
  docker: () => import('prismjs/components/prism-docker.min'),
  go: () => import('prismjs/components/prism-go.min'),
  graphql: () => import('prismjs/components/prism-graphql.min'),
  haskell: () => import('prismjs/components/prism-haskell.min'),
  ini: () => import('prismjs/components/prism-ini.min'),
  java,
  json: () => import('prismjs/components/prism-json.min'),
  jsx,
  kotlin: () => import('prismjs/components/prism-kotlin.min'),
  latex: () => import('prismjs/components/prism-latex.min'),
  lua: () => import('prismjs/components/prism-lua.min'),
  makefile: () => import('prismjs/components/prism-makefile.min'),
  markdown: () => import('prismjs/components/prism-markdown.min'),
  matlab: () => import('prismjs/components/prism-matlab.min'),
  mermaid: () => import('prismjs/components/prism-mermaid.min'),
  nginx: () => import('prismjs/components/prism-nginx.min'),
  objectivec: after([c], () => import('prismjs/components/prism-objectivec.min')),
  perl: () => import('prismjs/components/prism-perl.min'),
  php: after(
    [() => import('prismjs/components/prism-markup-templating.min')],
    () => import('prismjs/components/prism-php.min')
  ),
  powershell: () => import('prismjs/components/prism-powershell.min'),
  protobuf: () => import('prismjs/components/prism-protobuf.min'),
  python: () => import('prismjs/components/prism-python.min'),
  r: () => import('prismjs/components/prism-r.min'),
  ruby: () => import('prismjs/components/prism-ruby.min'),
  rust: () => import('prismjs/components/prism-rust.min'),
  scala: after([java], () => import('prismjs/components/prism-scala.min')),
  scss: () => import('prismjs/components/prism-scss.min'),
  sql: () => import('prismjs/components/prism-sql.min'),
  swift: () => import('prismjs/components/prism-swift.min'),
  toml: () => import('prismjs/components/prism-toml.min'),
  tsx: after([jsx, typescript], () => import('prismjs/components/prism-tsx.min')),
  typescript,
  yaml: () => import('prismjs/components/prism-yaml.min'),
}

/** 代码块语言名 → Prism 语言名 */
const aliases: Record<string, string> = {
  html: 'markup',
  xml: 'markup',
  vue: 'markup',
  js: 'javascript',
  ts: 'typescript',
  shell: 'bash',
  sh: 'bash',
  zsh: 'bash',
  'c++': 'cpp',
  cc: 'cpp',
  cplusplus: 'cpp',
  cs: 'csharp',
  'c#': 'csharp',
  dockerfile: 'docker',
  golang: 'go',
  hs: 'haskell',
  kt: 'kotlin',
  tex: 'latex',
  mk: 'makefile',
  md: 'markdown',
  objc: 'objectivec',
  py: 'python',
  rb: 'ruby',
  rs: 'rust',
  yml: 'yaml',
}

/** 支持高亮时返回 Prism 语言名，否则返回 null */
export function getHighlightLang(infostring: string): string | null {
  const lang = Object.hasOwn(aliases, infostring) ? aliases[infostring] : infostring
  return Object.hasOwn(loaders, lang) ? lang : null
}

export function isHighlightLoaded(lang: string): boolean {
  return Object.hasOwn(Prism.languages, lang)
}

export function loadHighlight(lang: string): Promise<unknown> {
  return loaders[lang]()
}
