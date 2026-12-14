// Fails when the library's JavaScript uses a name it never declared or imported: the bundler accepts such code, which
// then throws when it runs (setFromURL() did, after a function was moved to another file).
const ts = require('typescript')
const path = require('path')

const root = path.resolve(__dirname, '..')
const files = ts.sys.readDirectory(path.join(root, 'src'), ['.js'], ['lib'])
const program = ts.createProgram(files, {
    allowJs: true,
    checkJs: true,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
})

const CANNOT_FIND_NAME = [2304, 2552]
const problems = files.flatMap((file) => {
    const source = program.getSourceFile(file)
    return program
        .getSemanticDiagnostics(source)
        .filter((d) => CANNOT_FIND_NAME.includes(d.code))
        .filter((d) => source.text.lastIndexOf('/**', d.start) <= source.text.lastIndexOf('*/', d.start)) // not a JSDoc type
        .map((d) => {
            const { line } = source.getLineAndCharacterOfPosition(d.start)
            return `${path.relative(root, file)}:${line + 1} ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`
        })
})

if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
}
console.log(`No undefined names in ${files.length} source files.`)
