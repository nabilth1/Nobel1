"use strict";

/*
 * Safe Client-Side Mathematical Equivalence Engine
 * ZERO eval() / ZERO new Function()
 * Uses a recursive-descent parser with deterministic multi-point sampling for algebraic equivalence
 * and strict DEG vs RAD angle handling.
 */
(function () {
  const ARABIC_DIGIT_MAP = {
    "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
    "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
    "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
    "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9"
  };

  function normalizeArabicInput(raw) {
    return String(raw == null ? "" : raw)
      // Remove invisible BiDi/zero-width markers often inserted by mobile keyboards
      .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
      // Convert Eastern Arabic (٠-٩) & Persian (۰-۹) digits to Western (0-9)
      .replace(/[٠-٩۰-۹]/g, (d) => ARABIC_DIGIT_MAP[d] || d)
      // Convert Arabic decimal/thousands marks
      .replace(/(\d)٬(\d)/g, "$1$2")
      .replace(/٫/g, ".")
      // Unify minus, multiplication, division signs across mobile keyboards
      .replace(/[−–—﹘﹣]/g, "-")
      .replace(/[×·∗∙]/g, "*")
      .replace(/[÷⁄∕]/g, "/")
      // Collapse extra whitespace
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeInput(raw) {
    let s = normalizeArabicInput(raw);
    if (!s) return "";

    // Convert LaTeX commands without breaking braces first
    s = s
      .replace(/\\left/g, "")
      .replace(/\\right/g, "")
      .replace(/\\cdot/g, "*")
      .replace(/\\times/g, "*")
      .replace(/\\div/g, "/")
      .replace(/\\pi/g, "pi")
      .replace(/\\infty/g, "Infinity")
      .replace(/\\circ/g, "°")
      .replace(/\\text\{[^}]*\}/g, "")
      .replace(/\\ln/g, "ln")
      .replace(/\\log_\{?10\}?/g, "log10")
      .replace(/\\log/g, "log")
      .replace(/\\sin/g, "sin")
      .replace(/\\cos/g, "cos")
      .replace(/\\tan/g, "tan")
      .replace(/\\cot/g, "cot");

    // Replace balanced LaTeX commands iteratively (supports arbitrary nesting like \frac{\sqrt{2}}{2})
    function replaceCommand(str, cmd, fn) {
      let out = str;
      for (let pass = 0; pass < 10; pass++) {
        const idx = out.indexOf(cmd);
        if (idx === -1) break;
        const grp = readBrace(out, idx + cmd.length - 1);
        if (!grp) break;
        out = out.slice(0, idx) + fn(grp.content, out.slice(grp.end)) + out.slice(grp.end);
      }
      return out;
    }

    for (let pass = 0; pass < 8; pass++) {
      const idx = s.indexOf("\\frac{");
      if (idx === -1) break;
      const num = readBrace(s, idx + 5);
      if (!num || s[num.end] !== "{") break;
      const den = readBrace(s, num.end);
      if (!den) break;
      s = s.slice(0, idx) + "((" + num.content + ")/(" + den.content + "))" + s.slice(den.end);
    }

    s = replaceCommand(s, "\\sqrt[3]{", (body) => "cbrt(" + body + ")");
    s = replaceCommand(s, "\\cbrt{", (body) => "cbrt(" + body + ")");
    s = replaceCommand(s, "\\sqrt{", (body) => "sqrt(" + body + ")");
    s = replaceCommand(s, "\\abs{", (body) => "abs(" + body + ")");

    // Replace remaining braces with parens for parser uniformity
    s = s
      .replace(/\{/g, "(")
      .replace(/\}/g, ")")
      .replace(/−/g, "-")
      .replace(/–/g, "-")
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/·/g, "*")
      .replace(/π/g, "pi")
      .replace(/∛\s*\(/g, "cbrt(")
      .replace(/∛\s*([0-9]+(?:\.[0-9]+)?|[a-zA-Z]+)/g, "cbrt($1)")
      .replace(/√\s*\(/g, "sqrt(")
      .replace(/√\s*([0-9]+(?:\.[0-9]+)?|[a-zA-Z]+)/g, "sqrt($1)")
      .replace(/²/g, "^2")
      .replace(/³/g, "^3")
      .replace(/,/g, ".");

    // Convert |expr| pairs to abs(expr) safely (handles non-nested or simple nested bars)
    while (s.includes("|")) {
      const first = s.indexOf("|");
      const second = s.indexOf("|", first + 1);
      if (second === -1) break;
      s = s.slice(0, first) + "abs(" + s.slice(first + 1, second) + ")" + s.slice(second + 1);
    }

    return s.replace(/\s+/g, "");
  }

  function readBrace(str, startIdx) {
    if (str[startIdx] !== "{") return null;
    let depth = 0;
    for (let i = startIdx; i < str.length; i++) {
      if (str[i] === "{") depth++;
      else if (str[i] === "}") {
        depth--;
        if (depth === 0) return { content: str.slice(startIdx + 1, i), end: i + 1 };
      }
    }
    return null;
  }

  const FUNCTIONS = new Set(["sqrt", "cbrt", "abs", "sin", "cos", "tan", "cot", "ln", "log", "log10"]);
  const CONSTANTS = { pi: Math.PI, e: Math.E, infinity: Infinity };

  function tokenize(expr) {
    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (/[0-9.]/.test(ch)) {
        let j = i;
        while (j < expr.length && /[0-9.]/.test(expr[j])) j++;
        const num = parseFloat(expr.slice(i, j));
        if (!Number.isFinite(num)) throw new Error("Invalid number");
        tokens.push({ type: "num", value: num });
        i = j;
        continue;
      }
      if (/[a-zA-Z]/.test(ch)) {
        let j = i;
        while (j < expr.length && /[a-zA-Z0-9]/.test(expr[j])) j++;
        const word = expr.slice(i, j).toLowerCase();
        if (FUNCTIONS.has(word)) {
          tokens.push({ type: "fn", value: word });
        } else if (word in CONSTANTS) {
          tokens.push({ type: "num", value: CONSTANTS[word] });
        } else if (word === "x") {
          tokens.push({ type: "var", value: "x" });
        } else {
          // Support implicit product like "2x" already tokenized, or "ex" / "pix"
          if (word.endsWith("x") && word.slice(0, -1) in CONSTANTS) {
            tokens.push({ type: "num", value: CONSTANTS[word.slice(0, -1)] });
            tokens.push({ type: "var", value: "x" });
          } else {
            throw new Error("Unknown symbol: " + word);
          }
        }
        i = j;
        continue;
      }
      if ("+-*/^()°".includes(ch)) {
        tokens.push({ type: "op", value: ch });
        i++;
        continue;
      }
      throw new Error("Unexpected char: " + ch);
    }

    // Insert implicit multiplication tokens
    const out = [];
    for (let k = 0; k < tokens.length; k++) {
      const cur = tokens[k];
      if (out.length > 0) {
        const prev = out[out.length - 1];
        const prevEndsValue =
          prev.type === "num" ||
          prev.type === "var" ||
          (prev.type === "op" && (prev.value === ")" || prev.value === "°"));
        const curStartsValue =
          cur.type === "num" ||
          cur.type === "var" ||
          cur.type === "fn" ||
          (cur.type === "op" && cur.value === "(");
        if (prevEndsValue && curStartsValue) {
          out.push({ type: "op", value: "*" });
        }
      }
      out.push(cur);
    }
    return out;
  }

  function evaluateTokens(tokens, xVal, angleMode) {
    let pos = 0;
    const isDeg = String(angleMode || "DEG").toUpperCase() === "DEG";

    function peek() {
      return tokens[pos] || null;
    }

    function consume() {
      return tokens[pos++];
    }

    function parseExpr() {
      let left = parseTerm();
      while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const right = parseTerm();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parseUnary();
      while (peek() && peek().type === "op" && (peek().value === "*" || peek().value === "/")) {
        const op = consume().value;
        const right = parseUnary();
        if (op === "/") {
          if (Math.abs(right) < 1e-12) return NaN;
          left = left / right;
        } else {
          left = left * right;
        }
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === "op" && peek().value === "+") {
        consume();
        return parseUnary();
      }
      if (peek() && peek().type === "op" && peek().value === "-") {
        consume();
        return -parseUnary();
      }
      return parsePower();
    }

    function parsePower() {
      let base = parsePostfix();
      if (peek() && peek().type === "op" && peek().value === "^") {
        consume();
        const exp = parseUnary(); // right-associative
        if (base < 0 && !Number.isInteger(exp)) return NaN;
        base = Math.pow(base, exp);
      }
      return base;
    }

    function parsePostfix() {
      let val = parsePrimary();
      while (peek() && peek().type === "op" && peek().value === "°") {
        consume();
        // Degree suffix converts the number directly to radians for trig evaluation
        val = { __isDegree: true, value: val };
      }
      return val && typeof val === "object" && val.__isDegree ? val.value : val;
    }

    function angleToRad(rawArg, hadDegreeSuffix) {
      if (hadDegreeSuffix) return (rawArg * Math.PI) / 180;
      return isDeg ? (rawArg * Math.PI) / 180 : rawArg;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error("Unexpected end of expression");

      if (tok.type === "num") {
        consume();
        return tok.value;
      }
      if (tok.type === "var") {
        consume();
        return xVal;
      }
      if (tok.type === "op" && tok.value === "(") {
        consume();
        const v = parseExpr();
        if (!peek() || peek().type !== "op" || peek().value !== ")") {
          throw new Error("Missing closing parenthesis");
        }
        consume();
        return v;
      }
      if (tok.type === "fn") {
        const fn = consume().value;
        let argVal;
        let hadDegree = false;
        if (peek() && peek().type === "op" && peek().value === "(") {
          consume();
          const startPos = pos;
          argVal = parseExpr();
          // Detect explicit degree symbol inside function call
          for (let p = startPos; p < pos; p++) {
            if (tokens[p].type === "op" && tokens[p].value === "°") hadDegree = true;
          }
          if (!peek() || peek().type !== "op" || peek().value !== ")") {
            throw new Error("Missing closing parenthesis for " + fn);
          }
          consume();
        } else {
          argVal = parseUnary();
        }

        switch (fn) {
          case "sqrt": return argVal < 0 ? NaN : Math.sqrt(argVal);
          case "cbrt": return Math.cbrt(argVal);
          case "abs": return Math.abs(argVal);
          case "ln": return argVal <= 0 ? NaN : Math.log(argVal);
          case "log":
          case "log10": return argVal <= 0 ? NaN : Math.log10(argVal);
          case "sin": return Math.sin(angleToRad(argVal, hadDegree));
          case "cos": return Math.cos(angleToRad(argVal, hadDegree));
          case "tan": {
            const rad = angleToRad(argVal, hadDegree);
            const c = Math.cos(rad);
            return Math.abs(c) < 1e-12 ? NaN : Math.tan(rad);
          }
          case "cot": {
            const rad = angleToRad(argVal, hadDegree);
            const s = Math.sin(rad);
            return Math.abs(s) < 1e-12 ? NaN : Math.cos(rad) / s;
          }
          default: throw new Error("Unknown function: " + fn);
        }
      }
      throw new Error("Unexpected token");
    }

    const res = parseExpr();
    if (pos !== tokens.length) throw new Error("Trailing tokens");
    return res;
  }

  function safeEval(expr, xVal, angleMode) {
    const norm = normalizeInput(expr);
    if (!norm) return { ok: false, error: "empty" };
    if (norm.includes("=")) {
      const parts = norm.split("=");
      if (parts.length !== 2 || !parts[1]) return { ok: false, error: "syntax" };
      // If user typed "x=3" or "ans=16", evaluate RHS
      const tokens = tokenize(parts[1]);
      const val = evaluateTokens(tokens, xVal, angleMode);
      return { ok: true, value: val, tokens };
    }
    const tokens = tokenize(norm);
    const val = evaluateTokens(tokens, xVal, angleMode);
    return { ok: true, value: val, tokens };
  }

  function hasVariableX(tokens) {
    return Array.isArray(tokens) && tokens.some((t) => t.type === "var");
  }

  function checkEquivalence(userInput, expectedExpr, opts) {
    const options = opts || {};
    const angleMode = String(options.angleMode || "DEG").toUpperCase();
    const tol = typeof options.tol === "number" ? options.tol : 1e-6;

    const rawUser = String(userInput == null ? "" : userInput).trim();
    if (!rawUser) {
      return {
        valid: false,
        ok: false,
        message: "اكتب إجابتك أولاً باستخدام لوحة الرموز الرياضية ثم اضغط «تحقق من حلي»."
      };
    }

    let uTokens, eTokens;
    try {
      const uRes = safeEval(rawUser, 1.37, angleMode);
      if (!uRes.ok) throw new Error("bad user");
      uTokens = uRes.tokens;
    } catch (_err) {
      return {
        valid: false,
        ok: false,
        message: "تعذّر قراءة الصيغة المُدخلة. تأكّد من إغلاق الأقواس أو استخدم لوحة الرموز الرياضية."
      };
    }

    try {
      const eRes = safeEval(expectedExpr, 1.37, angleMode);
      if (!eRes.ok) throw new Error("bad expected");
      eTokens = eRes.tokens;
    } catch (_err) {
      return {
        valid: false,
        ok: false,
        message: "خطأ داخلي في صيغة الإجابة المرجعية."
      };
    }

    const usesX = hasVariableX(uTokens) || hasVariableX(eTokens);
    const samplePoints = usesX ? [-2.3, -0.7, 0.4, 1.37, 2.5, 4.1] : [0];

    let matchedCount = 0;
    let comparableCount = 0;
    let lastU = NaN;
    let lastE = NaN;

    for (let i = 0; i < samplePoints.length; i++) {
      const x = samplePoints[i];
      let uv, ev;
      try {
        uv = evaluateTokens(uTokens, x, angleMode);
        ev = evaluateTokens(eTokens, x, angleMode);
      } catch (_err) {
        return {
          valid: false,
          ok: false,
          message: "الصيغة الرياضية غير مكتملة."
        };
      }
      lastU = uv;
      lastE = ev;
      if (Number.isNaN(uv) && Number.isNaN(ev)) continue;
      comparableCount++;
      if (!Number.isFinite(uv) || !Number.isFinite(ev)) continue;
      const scale = Math.max(1, Math.abs(ev));
      if (Math.abs(uv - ev) <= tol * scale) {
        matchedCount++;
      }
    }

    const ok = comparableCount > 0 && matchedCount === comparableCount;
    const formatNum = (n) => {
      if (!Number.isFinite(n)) return "غير معرّف";
      return String(Math.round(n * 100000) / 100000);
    };

    return {
      valid: true,
      ok,
      angleMode,
      userValue: lastU,
      expectedValue: lastE,
      message: ok
        ? "ممتاز! إجابتك متكافئة رياضياً مع الناتج الصحيح (" + formatNum(lastE) + ") في وضع " + (angleMode === "DEG" ? "الدرجات °" : "الراديان rad") + "."
        : "الإجابة غير مطابقة بعد. قيمة عبارتك ≈ " + formatNum(lastU) + " بينما القيمة المطلوبة ≈ " + formatNum(lastE) + " (وضع الزاوية: " + (angleMode === "DEG" ? "DEG °" : "RAD") + "). راجع سلّم التصحيح أدناه."
    };
  }

  window.MASAR_EVAL = {
    normalizeArabicInput,
    normalizeInput,
    safeEval: function (expr, angleMode, xVal) {
      return safeEval(expr, typeof xVal === "number" ? xVal : 0, angleMode || "DEG");
    },
    checkEquivalence
  };
})();
