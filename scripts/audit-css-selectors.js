const fs = require('node:fs');
const path = require('node:path');

function files(dir, extension, result = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory() && !['node_modules', '.staging', '.git', '.codex', '.agents', 'artifacts'].includes(entry.name)) files(file, extension, result);
        else if (file.endsWith(extension)) result.push(file);
    }
    return result;
}

const sources = [...files('.', '.ejs'), ...files('.', '.js')]
    .map((file) => fs.readFileSync(file, 'utf8')).join('\n');
const templates = files('views', '.ejs');
const cssFiles = files('public/css', '.css');
const candidates = [];
const missingStylesheets = [];

for (const file of templates) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(/href="\/css\/([^"?#]+\.css)(?:[?#][^"]*)?"/g)) {
        const stylesheet = path.join('public', 'css', match[1]);
        if (!fs.existsSync(stylesheet)) missingStylesheets.push({ template: file, stylesheet });
    }
}

for (const file of cssFiles) {
    const css = fs.readFileSync(file, 'utf8');
    const selectors = css.match(/[^{}]+(?=\s*\{)/g) || [];
    for (const selectorGroup of selectors) {
        for (const selector of selectorGroup.split(',')) {
            const classes = selector.match(/\.([A-Za-z_][\w-]*)/g) || [];
            for (const classSelector of classes) {
                const name = classSelector.slice(1);
                if (!sources.includes(name)) candidates.push({ file, selector: selector.trim(), className: name });
            }
        }
    }
}

const unique = [...new Map(candidates.map((item) => [`${item.file}:${item.selector}:${item.className}`, item])).values()];
process.stdout.write(JSON.stringify({
    cssFiles: cssFiles.length,
    templates: templates.length,
    missingStylesheets,
    potentialUnused: unique.length,
    candidates: unique
}, null, 2) + '\n');
