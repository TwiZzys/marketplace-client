import fs from "fs";
import path from "path";

// 1. Валідація аргументів
const targetFileArg = process.argv[2];
if (!targetFileArg) {
  console.error("❌ Помилка: Вкажіть шлях до TSX файлу.");
  process.exit(1);
}

const absolutePath = path.resolve(targetFileArg);
if (!fs.existsSync(absolutePath)) {
  console.error(`❌ Файл не знайдено: ${absolutePath}`);
  process.exit(1);
}

const fileDir = path.dirname(absolutePath);
const fileNameWithoutExt = path.basename(
  absolutePath,
  path.extname(absolutePath),
);

// 2. Допоміжні функції
function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toKebabCase(str) {
  return str
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/[_\s]+/g, "-")
    .toLowerCase();
}

function stripComments(code, { keepStrings = true } = {}) {
  let result = "";
  let i = 0;
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inTemplate = false;

  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];
    const isEscaped = code[i - 1] === "\\";

    if (keepStrings) {
      if (!inDoubleQuote && !inTemplate && ch === "'" && !isEscaped) {
        inSingleQuote = !inSingleQuote;
        result += ch;
        i++;
        continue;
      }
      if (!inSingleQuote && !inTemplate && ch === '"' && !isEscaped) {
        inDoubleQuote = !inDoubleQuote;
        result += ch;
        i++;
        continue;
      }
      if (!inSingleQuote && !inDoubleQuote && ch === "`" && !isEscaped) {
        inTemplate = !inTemplate;
        result += ch;
        i++;
        continue;
      }
    }

    const insideString = inSingleQuote || inDoubleQuote || inTemplate;

    if (!insideString && ch === "/" && next === "/") {
      while (i < code.length && code[i] !== "\n") {
        i++;
      }
      continue;
    }

    if (!insideString && ch === "/" && next === "*") {
      i += 2;
      while (i < code.length && !(code[i] === "*" && code[i + 1] === "/")) {
        i++;
      }
      i += 2;
      result += " ";
      continue;
    }

    result += ch;
    i++;
  }

  return result;
}

function stripScssComments(content) {
  return stripComments(content, { keepStrings: true });
}

// Зчитує збалансовану пару { ... } або ( ... ) з урахуванням лапок та екранування
function readBalancedBlock(code, openIdx, openChar, closeChar) {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;

  for (let i = openIdx; i < code.length; i++) {
    const ch = code[i];
    const isEscaped = code[i - 1] === "\\";

    if (!inDouble && !inTemplate && ch === "'" && !isEscaped) {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && !inTemplate && ch === '"' && !isEscaped) {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble && ch === "`" && !isEscaped) {
      inTemplate = !inTemplate;
      continue;
    }

    if (inSingle || inDouble || inTemplate) continue;

    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return { content: code.slice(openIdx + 1, i), endIdx: i };
      }
    }
  }

  return null;
}

// Дістає усі рядкові літерали ("...", '...', `...`) з фрагмента виразу
function extractStringLiterals(expr) {
  const literals = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      i++;
      let buf = "";

      while (i < expr.length) {
        const cur = expr[i];
        if (cur === "\\" && i + 1 < expr.length) {
          buf += expr[i + 1];
          i += 2;
          continue;
        }
        if (cur === quote) {
          i++;
          break;
        }
        buf += cur;
        i++;
      }

      literals.push(buf);
      continue;
    }

    i++;
  }

  return literals;
}

// 3. Читання TSX та збір класів із різних конструкцій
const rawTsxContent = fs.readFileSync(absolutePath, "utf8");
const tsxContent = stripComments(rawTsxContent, { keepStrings: true });

const validClassNameRegex = /^[a-zA-Z_-][a-zA-Z0-9_-]*$/;
const classesMap = new Map();

function addClassToken(token) {
  const cleanCls = token.trim();
  if (!cleanCls || cleanCls.length < 2) return;
  if (!validClassNameRegex.test(cleanCls)) return;

  const baseBlock = cleanCls.split("__")[0].split("--")[0];
  if (!baseBlock || !validClassNameRegex.test(baseBlock)) return;

  if (!classesMap.has(baseBlock)) {
    classesMap.set(baseBlock, new Set());
  }
  classesMap.get(baseBlock).add(cleanCls);
}

function collectFromStringFragment(fragment) {
  if (!fragment) return;
  fragment.split(/\s+/g).forEach(addClassToken);
}

function collectFromExpression(expr) {
  if (!expr) return;
  const literals = extractStringLiterals(expr);
  literals.forEach(collectFromStringFragment);
}

// 3.1. Атрибути className=...
const classNameAttrRegex = /\bclassName\s*=\s*/g;
let attrMatch;

while ((attrMatch = classNameAttrRegex.exec(tsxContent)) !== null) {
  let idx = classNameAttrRegex.lastIndex;
  while (idx < tsxContent.length && /\s/.test(tsxContent[idx])) {
    idx++;
  }

  const startChar = tsxContent[idx];
  if (!startChar) continue;

  if (startChar === '"' || startChar === "'" || startChar === "`") {
    const quoted = extractStringLiterals(tsxContent.slice(idx));
    if (quoted[0]) collectFromStringFragment(quoted[0]);
    classNameAttrRegex.lastIndex = idx + 1;
  } else if (startChar === "{") {
    const balanced = readBalancedBlock(tsxContent, idx, "{", "}");
    if (balanced) {
      collectFromExpression(balanced.content);
      classNameAttrRegex.lastIndex = balanced.endIdx + 1;
    }
  }
}

// 3.2. Виклики s(...), clsx(...), classNames(...), cn(...)
const helperCallRegex = /\b(?:s|clsx|classNames|cn)\s*\(/g;
let callMatch;

while ((callMatch = helperCallRegex.exec(tsxContent)) !== null) {
  const openParenIdx = tsxContent.indexOf("(", callMatch.index);
  if (openParenIdx === -1) continue;

  const balanced = readBalancedBlock(tsxContent, openParenIdx, "(", ")");
  if (balanced) {
    collectFromExpression(balanced.content);
    helperCallRegex.lastIndex = balanced.endIdx + 1;
  }
}

if (classesMap.size === 0) {
  console.log("⚠️ Класів для БЕМ не знайдено.");
  process.exit(0);
}

// 4. Фільтрація та порядок блоків: головний блок компонента перший, додаткові — далі
const mainBlockName = toKebabCase(fileNameWithoutExt);
const filteredClassesMap = new Map();

classesMap.forEach((classes, block) => {
  const normalizedBlock = toKebabCase(block);
  const isMainComponentBlock = normalizedBlock === mainBlockName;
  const hasBemChildren = Array.from(classes).some((cls) => cls !== block);

  if (isMainComponentBlock || hasBemChildren) {
    filteredClassesMap.set(block, classes);
  } else {
    console.log(`🧹 Пропущено загальний/одинарний клас без БЕМ: .${block}`);
  }
});

if (filteredClassesMap.size === 0) {
  console.log("⚠️ Валідних БЕМ-блоків не виявлено.");
  process.exit(0);
}

const sortedEntries = Array.from(filteredClassesMap.entries()).sort(
  ([blockA], [blockB]) => {
    const aIsMain = toKebabCase(blockA) === mainBlockName;
    const bIsMain = toKebabCase(blockB) === mainBlockName;

    if (aIsMain && !bIsMain) return -1;
    if (!aIsMain && bIsMain) return 1;
    return 0;
  },
);

// 5. Безпечний пошук меж БЕМ-блоку в SCSS з урахуванням рядків і коментарів
function findBlockBounds(content, blockName) {
  const targetPattern = `.${blockName}`;
  let searchFrom = 0;

  while (searchFrom < content.length) {
    const foundIdx = content.indexOf(targetPattern, searchFrom);
    if (foundIdx === -1) return null;

    const charBefore = content[foundIdx - 1];
    const charAfter = content[foundIdx + targetPattern.length];

    const validBefore = !charBefore || /[\s,;}]/.test(charBefore);
    const validAfter = !charAfter || /[\s{:,.]/.test(charAfter);

    if (validBefore && validAfter) {
      let openBraceIdx = -1;
      let inSingle = false;
      let inDouble = false;
      let inLineComment = false;
      let inBlockComment = false;

      for (let i = foundIdx + targetPattern.length; i < content.length; i++) {
        const ch = content[i];
        const next = content[i + 1];

        if (inLineComment) {
          if (ch === "\n") inLineComment = false;
          continue;
        }
        if (inBlockComment) {
          if (ch === "*" && next === "/") {
            inBlockComment = false;
            i++;
          }
          continue;
        }
        if (inSingle) {
          if (ch === "'" && content[i - 1] !== "\\") inSingle = false;
          continue;
        }
        if (inDouble) {
          if (ch === '"' && content[i - 1] !== "\\") inDouble = false;
          continue;
        }

        if (ch === "/" && next === "/") {
          inLineComment = true;
          i++;
          continue;
        }
        if (ch === "/" && next === "*") {
          inBlockComment = true;
          i++;
          continue;
        }
        if (ch === "'") {
          inSingle = true;
          continue;
        }
        if (ch === '"') {
          inDouble = true;
          continue;
        }

        if (ch === ";") break;

        if (ch === "{") {
          openBraceIdx = i;
          break;
        }
      }

      if (openBraceIdx !== -1) {
        let depth = 0;
        let closeBraceIdx = -1;
        inSingle = false;
        inDouble = false;
        inLineComment = false;
        inBlockComment = false;

        for (let i = openBraceIdx; i < content.length; i++) {
          const ch = content[i];
          const next = content[i + 1];

          if (inLineComment) {
            if (ch === "\n") inLineComment = false;
            continue;
          }
          if (inBlockComment) {
            if (ch === "*" && next === "/") {
              inBlockComment = false;
              i++;
            }
            continue;
          }
          if (inSingle) {
            if (ch === "'" && content[i - 1] !== "\\") inSingle = false;
            continue;
          }
          if (inDouble) {
            if (ch === '"' && content[i - 1] !== "\\") inDouble = false;
            continue;
          }

          if (ch === "/" && next === "/") {
            inLineComment = true;
            i++;
            continue;
          }
          if (ch === "/" && next === "*") {
            inBlockComment = true;
            i++;
            continue;
          }
          if (ch === "'") {
            inSingle = true;
            continue;
          }
          if (ch === '"') {
            inDouble = true;
            continue;
          }

          if (ch === "{") depth++;
          if (ch === "}") {
            depth--;
            if (depth === 0) {
              closeBraceIdx = i;
              break;
            }
          }
        }

        if (closeBraceIdx !== -1) {
          return {
            start: foundIdx,
            end: closeBraceIdx,
            openBrace: openBraceIdx,
          };
        }
      }
    }

    searchFrom = foundIdx + targetPattern.length;
  }

  return null;
}

function buildSelector(block, cls) {
  if (cls.includes("__")) {
    return `&__${cls.slice(`${block}__`.length)}`;
  }
  if (cls.includes("--")) {
    return `&${cls.slice(block.length)}`;
  }
  return `.${cls}`;
}

// Модифікатори одразу після свого базового елемента або блоку
function orderBlockClasses(block, classesSet) {
  const rawList = Array.from(classesSet).filter((cls) => cls !== block);

  const blockModifiers = [];
  const baseElements = [];
  const elementModifiersMap = new Map();
  const orphanModifiers = [];

  for (const cls of rawList) {
    if (!cls.includes("--")) {
      baseElements.push(cls);
      continue;
    }

    const baseBeforeMod = cls.split("--")[0];
    if (baseBeforeMod === block) {
      blockModifiers.push(cls);
    } else if (rawList.includes(baseBeforeMod)) {
      if (!elementModifiersMap.has(baseBeforeMod)) {
        elementModifiersMap.set(baseBeforeMod, []);
      }
      elementModifiersMap.get(baseBeforeMod).push(cls);
    } else {
      orphanModifiers.push(cls);
    }
  }

  const ordered = [...blockModifiers];

  for (const baseCls of baseElements) {
    ordered.push(baseCls);
    const mods = elementModifiersMap.get(baseCls);
    if (mods && mods.length > 0) {
      ordered.push(...mods);
    }
  }

  ordered.push(...orphanModifiers);
  return ordered;
}

function hasSelectorInBlock(blockBody, selector) {
  const cleanBody = stripScssComments(blockBody);
  const pattern = new RegExp(`${escapeRegExp(selector)}(?=[\\s{:}]|$)`);
  return pattern.test(cleanBody);
}

function generateBlockContent(block, classes) {
  const lines = [`.${block} {`];
  const orderedClasses = orderBlockClasses(block, classes);

  orderedClasses.forEach((cls) => {
    const selector = buildSelector(block, cls);
    lines.push(`\t${selector} {`, "", "\t}");
  });

  lines.push("}");
  return lines.join("\n");
}

// 6. Синхронізація SCSS без затирання існуючих стилів
const scssDir = path.join(fileDir, "scss");
if (!fs.existsSync(scssDir)) {
  fs.mkdirSync(scssDir, { recursive: true });
}

const outputPath = path.join(scssDir, `${fileNameWithoutExt}.module.scss`);
const fileAlreadyExists = fs.existsSync(outputPath);

let scssContent = fileAlreadyExists
  ? fs.readFileSync(outputPath, "utf8")
  : `@use "@scss/vars" as *;\n\n`;

let globalHasChanges = false;

sortedEntries.forEach(([block, classes]) => {
  const bounds = findBlockBounds(scssContent, block);

  if (!bounds) {
    const newBlock = generateBlockContent(block, classes);
    scssContent = `${scssContent.trimEnd()}\n\n${newBlock}\n`;
    globalHasChanges = true;
    console.log(`✨ Створено новий блок: .${block}`);
  } else {
    const blockBody = scssContent.slice(bounds.openBrace + 1, bounds.end);
    const orderedClasses = orderBlockClasses(block, classes);
    let additions = "";

    orderedClasses.forEach((cls) => {
      const selector = buildSelector(block, cls);

      if (!hasSelectorInBlock(blockBody, selector)) {
        additions += `\t${selector} {\n\n\t}\n`;
      }
    });

    if (additions) {
      const needsLeadingNewline = !scssContent
        .slice(0, bounds.end)
        .endsWith("\n");
      const prefix = needsLeadingNewline ? "\n" : "";
      scssContent =
        scssContent.slice(0, bounds.end) +
        prefix +
        additions +
        scssContent.slice(bounds.end);

      globalHasChanges = true;
      console.log(`➕ Додано нові елементи в блок: .${block}`);
    }
  }
});

if (globalHasChanges || !fileAlreadyExists) {
  fs.writeFileSync(outputPath, `${scssContent.trimEnd()}\n`, "utf8");
  console.log(
    `✅ SCSS файл успішно оновлено: ${path.relative(process.cwd(), outputPath)}`,
  );
} else {
  console.log(`✨ Усі стилі актуальні, змін немає.`);
}

// 7. Автоматичне додавання імпорту в TSX (без дублювання, з підтримкою багаторядкових імпортів)
const currentTsx = fs.readFileSync(absolutePath, "utf8");
const styleImportPattern = new RegExp(
  `from\\s+["'][^"']*${escapeRegExp(fileNameWithoutExt)}\\.module\\.scss["']`,
);

if (!styleImportPattern.test(currentTsx)) {
  const importStatement = `import style from "./scss/${fileNameWithoutExt}.module.scss";`;
  const lines = currentTsx.split("\n");

  let lastImportEndIndex = -1;
  let inMultilineImport = false;

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    if (trimmed.startsWith("import ")) {
      inMultilineImport = !trimmed.includes(";") && !/\bfrom\b/.test(trimmed);
      lastImportEndIndex = idx;
      return;
    }

    if (inMultilineImport) {
      lastImportEndIndex = idx;
      if (trimmed.includes(";") || /\bfrom\b/.test(trimmed)) {
        inMultilineImport = false;
      }
    }
  });

  if (lastImportEndIndex !== -1) {
    lines.splice(lastImportEndIndex + 1, 0, importStatement);
  } else {
    lines.unshift(importStatement);
  }

  fs.writeFileSync(absolutePath, lines.join("\n"), "utf8");
  console.log(`🔗 Автоматично додано імпорт стилів у TSX файл.`);
}
