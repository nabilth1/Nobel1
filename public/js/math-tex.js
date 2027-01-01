"use strict";

(function () {
  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function readBracedGroup(str, startIdx) {
    if (str[startIdx] !== "{") return null;
    let depth = 0;
    for (let i = startIdx; i < str.length; i++) {
      if (str[i] === "{") depth++;
      else if (str[i] === "}") {
        depth--;
        if (depth === 0) {
          return { content: str.slice(startIdx + 1, i), endIdx: i + 1 };
        }
      }
    }
    return null;
  }

  function isBalancedBraces(str) {
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      if (str[i] === "{") depth++;
      else if (str[i] === "}") {
        depth--;
        if (depth < 0) return false;
      }
    }
    return depth === 0;
  }

  function parseMathTokens(raw) {
    let out = "";
    let i = 0;
    const s = String(raw || "");
    while (i < s.length) {
      if (s.startsWith("\\frac{", i)) {
        const num = readBracedGroup(s, i + 5);
        if (num && s[num.endIdx] === "{") {
          const den = readBracedGroup(s, num.endIdx);
          if (den) {
            out += '<span class="fb-frac"><span class="fb-num">' + parseMathTokens(num.content) + '</span><span class="fb-den">' + parseMathTokens(den.content) + "</span></span>";
            i = den.endIdx;
            continue;
          }
        }
      }
      if (s.startsWith("\\sqrt{", i)) {
        const body = readBracedGroup(s, i + 5);
        if (body) {
          out += '<span class="fb-rad">√<span class="fb-rad-body">' + parseMathTokens(body.content) + "</span></span>";
          i = body.endIdx;
          continue;
        }
      }
      if (s.startsWith("\\cbrt{", i)) {
        const body = readBracedGroup(s, i + 5);
        if (body) {
          out += '<span class="fb-rad"><sup>3</sup>√<span class="fb-rad-body">' + parseMathTokens(body.content) + "</span></span>";
          i = body.endIdx;
          continue;
        }
      }
      if (s.startsWith("\\abs{", i)) {
        const body = readBracedGroup(s, i + 4);
        if (body) {
          out += '<span class="fb-abs">' + parseMathTokens(body.content) + "</span>";
          i = body.endIdx;
          continue;
        }
      }
      if (s.startsWith("^{", i)) {
        const sup = readBracedGroup(s, i + 1);
        if (sup) {
          out += "<sup>" + parseMathTokens(sup.content) + "</sup>";
          i = sup.endIdx;
          continue;
        }
      }
      if (s.startsWith("_{", i)) {
        const sub = readBracedGroup(s, i + 1);
        if (sub) {
          out += "<sub>" + parseMathTokens(sub.content) + "</sub>";
          i = sub.endIdx;
          continue;
        }
      }
      if (s.startsWith("\\text{", i)) {
        const txt = readBracedGroup(s, i + 5);
        if (txt) {
          out += escapeHtml(txt.content);
          i = txt.endIdx;
          continue;
        }
      }
      if (s.startsWith("\\setminus", i)) {
        out += " ∖ ";
        i += 9;
        continue;
      }
      if (s.startsWith("\\circ", i)) {
        out += "°";
        i += 5;
        continue;
      }
      if (s[i] === "^" && i + 1 < s.length && /[A-Za-z0-9+\-′']/.test(s[i + 1])) {
        out += "<sup>" + escapeHtml(s[i + 1]) + "</sup>";
        i += 2;
        continue;
      }
      if (s[i] === "_" && i + 1 < s.length && /[A-Za-z0-9]/.test(s[i + 1])) {
        out += "<sub>" + escapeHtml(s[i + 1]) + "</sub>";
        i += 2;
        continue;
      }
      out += escapeHtml(s[i]);
      i++;
    }
    return out;
  }

  // Runs ONCE at top-level after toLatexCore to prevent double-backslash bugs (e.g., \\ln)
  function replaceMathSymbols(s) {
    return s
      .replace(/−/g, "-")
      .replace(/×/g, " \\times ")
      .replace(/÷/g, " \\div ")
      .replace(/·/g, " \\cdot ")
      .replace(/±/g, " \\pm ")
      .replace(/∓/g, " \\mp ")
      .replace(/≤/g, " \\le ")
      .replace(/≥/g, " \\ge ")
      .replace(/≠/g, " \\ne ")
      .replace(/∈/g, " \\in ")
      .replace(/∉/g, " \\notin ")
      .replace(/⊂/g, " \\subset ")
      .replace(/∩/g, " \\cap ")
      .replace(/∪/g, " \\cup ")
      .replace(/∅/g, " \\varnothing ")
      .replace(/∞/g, " \\infty ")
      .replace(/⇒/g, " \\Rightarrow ")
      .replace(/⇔/g, " \\Leftrightarrow ")
      .replace(/→/g, " \\to ")
      .replace(/∃/g, " \\exists ")
      .replace(/∂/g, " \\partial ")
      .replace(/∘/g, " \\circ ")
      .replace(/∫/g, " \\int ")
      .replace(/…/g, " \\ldots ")
      .replace(/Δ/g, " \\Delta ")
      .replace(/Σ_/g, "\\sum_")
      .replace(/Π_/g, "\\prod_")
      .replace(/Σ/g, " \\Sigma ")
      .replace(/Π/g, " \\Pi ")
      .replace(/α/g, " \\alpha ")
      .replace(/β/g, " \\beta ")
      .replace(/θ/g, " \\theta ")
      .replace(/ε/g, " \\varepsilon ")
      .replace(/π/g, " \\pi ")
      .replace(/ℕ/g, " \\mathbb{N} ")
      .replace(/ℚ/g, " \\mathbb{Q} ")
      .replace(/ℝ/g, " \\mathbb{R} ")
      .replace(/ℤ/g, " \\mathbb{Z} ")
      .replace(/𝕊/g, " \\mathbb{S} ")
      .replace(/𝕀/g, " \\mathbb{I} ")
      .replace(/✓/g, " \\checkmark ")
      .replace(/°/g, "^{\\circ}")
      .replace(/√([0-9]+(?:\.[0-9]+)?|[A-Za-zπ])/g, "\\sqrt{$1}")
      .replace(/∛([0-9]+(?:\.[0-9]+)?|[A-Za-zπ])/g, "\\sqrt[3]{$1}")
      .replace(/(^|[^\\A-Za-z])lim_/g, "$1\\lim_")
      .replace(/(^|[^\\A-Za-z])ln(?=[\s(\\|])/g, "$1\\ln")
      .replace(/(^|[^\\A-Za-z])log(?=[_\s(\\|])/g, "$1\\log")
      .replace(/(^|[^\\A-Za-z])sin(?=[\s(\\|])/g, "$1\\sin")
      .replace(/(^|[^\\A-Za-z])cos(?=[\s(\\|])/g, "$1\\cos")
      .replace(/(^|[^\\A-Za-z])tan(?=[\s(\\|])/g, "$1\\tan")
      .replace(/(^|[^\\A-Za-z])cot(?=[\s(\\|])/g, "$1\\cot")
      .replace(/(^|[^\\A-Za-z])det(?=[\s(\\|])/g, "$1\\det")
      .replace(/(^|[^\\A-Za-z])min\(/g, "$1\\min(")
      .replace(/(^|[^\\A-Za-z])Adj\(/g, "$1\\mathrm{Adj}(")
      // Wrap Arabic connector words appearing inside formulas with \text{}
      .replace(/([\u0600-\u06FF]+(?:\s+[\u0600-\u06FF]+)*)/g, "\\text{$1}");
  }

  function toLatexCore(raw) {
    let out = "";
    let i = 0;
    const s = String(raw || "");
    const openSetDepths = [];
    let braceDepth = 0;

    while (i < s.length) {
      // Preserve known LaTeX matrix/environment commands verbatim
      if (s.startsWith("\\begin{", i)) {
        const endEnv = s.indexOf("\\end{", i);
        if (endEnv !== -1) {
          const closeBrace = s.indexOf("}", endEnv + 5);
          if (closeBrace !== -1) {
            out += s.slice(i, closeBrace + 1);
            i = closeBrace + 1;
            continue;
          }
        }
      }
      if (s.startsWith("\\text{", i)) {
        const body = readBracedGroup(s, i + 5);
        if (body) {
          out += "\\text{" + body.content + "}";
          i = body.endIdx;
          continue;
        }
      }
      if (s.startsWith("\\frac{", i)) {
        const num = readBracedGroup(s, i + 5);
        if (num && s[num.endIdx] === "{") {
          const den = readBracedGroup(s, num.endIdx);
          if (den) {
            out += "\\frac{" + toLatexCore(num.content) + "}{" + toLatexCore(den.content) + "}";
            i = den.endIdx;
            continue;
          }
        }
      }
      if (s.startsWith("\\sqrt[", i)) {
        const endIdx = s.indexOf("]{", i + 6);
        if (endIdx !== -1) {
          const body = readBracedGroup(s, endIdx + 1);
          if (body) {
            out += "\\sqrt[" + s.slice(i + 6, endIdx) + "]{" + toLatexCore(body.content) + "}";
            i = body.endIdx;
            continue;
          }
        }
      }
      if (s.startsWith("\\sqrt{", i)) {
        const body = readBracedGroup(s, i + 5);
        if (body) {
          out += "\\sqrt{" + toLatexCore(body.content) + "}";
          i = body.endIdx;
          continue;
        }
      }
      if (s.startsWith("\\cbrt{", i)) {
        const body = readBracedGroup(s, i + 5);
        if (body) {
          out += "\\sqrt[3]{" + toLatexCore(body.content) + "}";
          i = body.endIdx;
          continue;
        }
      }
      if (s.startsWith("\\abs{", i)) {
        const body = readBracedGroup(s, i + 4);
        if (body) {
          out += "\\left|" + toLatexCore(body.content) + "\\right|";
          i = body.endIdx;
          continue;
        }
      }
      if (s.startsWith("^{", i)) {
        const sup = readBracedGroup(s, i + 1);
        if (sup) {
          out += "^{" + toLatexCore(sup.content) + "}";
          i = sup.endIdx;
          continue;
        }
      }
      if (s.startsWith("_{", i)) {
        const sub = readBracedGroup(s, i + 1);
        if (sub) {
          out += "_{" + toLatexCore(sub.content) + "}";
          i = sub.endIdx;
          continue;
        }
      }
      if (s.startsWith("\\setminus", i)) {
        out += " \\setminus ";
        i += 9;
        continue;
      }
      if (s.startsWith("\\mathbb{", i)) {
        const body = readBracedGroup(s, i + 7);
        if (body) {
          out += "\\mathbb{" + body.content + "}";
          i = body.endIdx;
          continue;
        }
      }
      if (s.startsWith("\\mathrm{", i)) {
        const body = readBracedGroup(s, i + 7);
        if (body) {
          out += "\\mathrm{" + body.content + "}";
          i = body.endIdx;
          continue;
        }
      }
      if (s[i] === "\\" && i + 1 < s.length && s[i + 1] === " ") {
        out += " \\setminus ";
        i += 2;
        continue;
      }
      if (s[i] === "\\" && i + 1 < s.length && (s[i + 1] === "{" || s[i + 1] === "}")) {
        out += s.slice(i, i + 2);
        i += 2;
        continue;
      }
      // Known single backslash command words stay intact
      if (s[i] === "\\" && i + 1 < s.length && /[A-Za-z]/.test(s[i + 1])) {
        let j = i + 1;
        while (j < s.length && /[A-Za-z]/.test(s[j])) j++;
        out += s.slice(i, j);
        i = j;
        continue;
      }
      if (s[i] === "{") {
        braceDepth++;
        openSetDepths.push(braceDepth);
        out += "\\{";
        i++;
        continue;
      }
      if (s[i] === "}") {
        if (openSetDepths.length > 0 && openSetDepths[openSetDepths.length - 1] === braceDepth) {
          openSetDepths.pop();
          out += "\\}";
        } else {
          out += "}";
        }
        braceDepth = Math.max(0, braceDepth - 1);
        i++;
        continue;
      }
      if (s[i] === "^" && i + 1 < s.length && /[A-Za-z0-9+\-′']/.test(s[i + 1])) {
        out += "^{" + (s[i + 1] === "′" ? "'" : s[i + 1]) + "}";
        i += 2;
        continue;
      }
      if (s[i] === "_" && i + 1 < s.length && /[A-Za-z0-9]/.test(s[i + 1])) {
        out += "_{" + s[i + 1] + "}";
        i += 2;
        continue;
      }
      if (s[i] === " ") {
        if (s.startsWith("   ", i)) {
          out += " \\quad ";
          i += 3;
          continue;
        }
        out += " ";
        i++;
        continue;
      }
      out += s[i];
      i++;
    }
    return out;
  }

  function toLatex(raw) {
    const core = toLatexCore(String(raw || ""));
    return replaceMathSymbols(core).replace(/′/g, "'");
  }

  function hasKatex() {
    return typeof window !== "undefined" && window.katex && typeof window.katex.renderToString === "function";
  }

  function renderLatexString(expr, displayMode) {
    const clean = String(expr == null ? "" : expr).trim();
    if (!clean) return "";
    const latex = toLatex(clean);
    if (hasKatex() && isBalancedBraces(clean)) {
      try {
        return window.katex.renderToString(latex, {
          throwOnError: false,
          displayMode: !!displayMode,
          strict: false,
          trust: false
        });
      } catch (_err) {
        // Fallback below
      }
    }
    return '<span class="fb-math">' + parseMathTokens(clean) + "</span>";
  }

  function splitCompoundFormula(expr) {
    const s = String(expr || "").trim();
    if (!s || s.includes("\\begin{")) return [s];
    const parts = [];
    let start = 0;
    let braceDepth = 0;
    let parenDepth = 0;
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === "{") braceDepth++;
      else if (ch === "}") braceDepth = Math.max(0, braceDepth - 1);
      else if (ch === "(") parenDepth++;
      else if (ch === ")") parenDepth = Math.max(0, parenDepth - 1);

      if (braceDepth === 0 && parenDepth === 0) {
        // Match compound separator: 2+ spaces, comma, 2+ spaces
        const rest = s.slice(i);
        const sepMatch = rest.match(/^\s{2,},\s{2,}/);
        if (sepMatch) {
          const piece = s.slice(start, i).trim();
          if (piece) parts.push(piece);
          i += sepMatch[0].length;
          start = i;
          continue;
        }
      }
      i++;
    }
    const tail = s.slice(start).trim();
    if (tail) parts.push(tail);
    return parts.length ? parts : [s];
  }

  function describeCueForSpeech(rawExpr) {
    const t = String(rawExpr || "").trim();
    if (!t) return "";
    const exact = {
      "=": "يساوي",
      "+": "زائد",
      "−": "ناقص",
      "-": "ناقص",
      "±": "موجب أو سالب",
      "∓": "سالب أو موجب",
      "×": "ضرب",
      "·": "ضرب",
      "÷": "تقسيم",
      "⇒": "يؤدي إلى",
      "⇔": "يكافئ",
      "≤": "أصغر أو يساوي",
      "≥": "أكبر أو يساوي",
      "≠": "لا يساوي",
      "<": "أصغر من",
      ">": "أكبر من",
      "Δ": "المميّز دلتا",
      "\\Delta": "المميّز دلتا",
      "∞": "ما لا نهاية",
      "π": "باي"
    };
    if (exact[t]) return exact[t];

    return t
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, (_, a, b) => describeCueForSpeech(a) + " على " + describeCueForSpeech(b))
      .replace(/\\sqrt\[3\]\{([^}]*)\}/g, (_, a) => "الجذر التكعيبي لـ " + describeCueForSpeech(a))
      .replace(/\\sqrt\{([^}]*)\}/g, (_, a) => "جذر " + describeCueForSpeech(a))
      .replace(/√([A-Za-zΔ0-9]+)/g, (_, a) => "جذر " + describeCueForSpeech(a))
      .replace(/([A-Za-z])_\{1\}/g, "$1 واحد")
      .replace(/([A-Za-z])_\{2\}/g, "$1 اثنين")
      .replace(/([A-Za-z])_\{n\}/g, "$1 نون")
      .replace(/([A-Za-z])_\{([^}]*)\}/g, "$1 عند $2")
      .replace(/([A-Za-z])_([0-9n])/g, "$1 $2")
      .replace(/\^\{2\}/g, " تربيع")
      .replace(/\^2\b/g, " تربيع")
      .replace(/\^\{3\}/g, " تكعيب")
      .replace(/\^3\b/g, " تكعيب")
      .replace(/\^\{([^}]*)\}/g, " أس $1")
      .replace(/\\Delta|Δ/g, "دلتا")
      .replace(/\\ln/g, "لوغاريتم طبيعي")
      .replace(/\\log/g, "لوغاريتم")
      .replace(/\\sin/g, "جيب")
      .replace(/\\cos/g, "جيب تمام")
      .replace(/\\tan/g, "ظل")
      .replace(/\\det/g, "محدد")
      .replace(/\\int/g, "تكامل")
      .replace(/\\lim/g, "نهاية")
      .replace(/\\sum|Σ/g, "مجموع")
      .replace(/\\prod|Π/g, "جداء")
      .replace(/\\partial|∂/g, "مشتق جزئي")
      .replace(/\\pm|±/g, "موجب أو سالب")
      .replace(/\\times|×/g, " ضرب ")
      .replace(/\\div|÷/g, " تقسيم ")
      .replace(/\\cdot|·/g, " ضرب ")
      .replace(/\\le|≤/g, " أصغر أو يساوي ")
      .replace(/\\ge|≥/g, " أكبر أو يساوي ")
      .replace(/\\ne|≠/g, " لا يساوي ")
      .replace(/\\in|∈/g, " ينتمي إلى ")
      .replace(/\\cup|∪/g, " اتحاد ")
      .replace(/\\cap|∩/g, " تقاطع ")
      .replace(/\\varnothing|∅/g, "المجموعة الخالية")
      .replace(/\\infty|∞/g, "ما لا نهاية")
      .replace(/\\pi|π/g, "باي")
      .replace(/\\text\{([^}]*)\}/g, "$1")
      .replace(/\\mathbb\{([A-Z])\}/g, "$1")
      .replace(/−/g, " ناقص ")
      .replace(/=/g, " يساوي ")
      .replace(/[\\{}]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Splits a formula segment into targetable mathematical terms & operators while keeping braces/parens intact
  function splitTopLevelCueTokens(expr) {
    const s = String(expr || "").trim();
    if (!s) return [];
    if (s.includes("\\begin{") || s.includes("\\sum_") || s.includes("\\prod_") || s.includes("\\lim_") || s.includes("\\int_")) {
      return [s];
    }
    const tokens = [];
    let buf = "";
    let braceDepth = 0;
    let parenDepth = 0;
    let bracketDepth = 0;

    const flush = () => {
      const t = buf.trim();
      if (t) tokens.push(t);
      buf = "";
    };

    const twoCharOps = ["⇒", "⇔", "≤", "≥", "≠", "→", "±", "∓"];
    const oneCharOps = ["=", "+", "−", "×", "÷", "<", ">"];

    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === "{") { braceDepth++; buf += ch; i++; continue; }
      if (ch === "}") { braceDepth = Math.max(0, braceDepth - 1); buf += ch; i++; continue; }
      if (ch === "(") { parenDepth++; buf += ch; i++; continue; }
      if (ch === ")") { parenDepth = Math.max(0, parenDepth - 1); buf += ch; i++; continue; }
      if (ch === "[") { bracketDepth++; buf += ch; i++; continue; }
      if (ch === "]") { bracketDepth = Math.max(0, bracketDepth - 1); buf += ch; i++; continue; }

      if (braceDepth === 0 && parenDepth === 0 && bracketDepth === 0) {
        if (twoCharOps.includes(ch)) {
          flush();
          tokens.push(ch);
          i++;
          continue;
        }
        if (oneCharOps.includes(ch)) {
          // Keep unary leading minus attached to the term following it (e.g. -b)
          const isUnaryMinus = (ch === "−" || ch === "-") && buf.trim() === "" && (tokens.length === 0 || ["=", "+", "−", "-", "±", "×", "÷", "⇒", "⇔"].includes(tokens[tokens.length - 1]));
          if (isUnaryMinus) {
            buf += ch;
            i++;
            continue;
          }
          flush();
          tokens.push(ch);
          i++;
          continue;
        }
        // Handle ASCII '-' as binary operator only when preceded by content
        if (ch === "-" && buf.trim() !== "") {
          flush();
          tokens.push("−");
          i++;
          continue;
        }
        // Handle LaTeX operator commands separated by spaces
        if (ch === "\\") {
          const opMatch = s.slice(i).match(/^\\(pm|mp|times|div|le|ge|ne|Rightarrow|Leftrightarrow|to|cup|cap)\b/);
          if (opMatch) {
            flush();
            tokens.push(opMatch[0]);
            i += opMatch[0].length;
            continue;
          }
        }
      }
      buf += ch;
      i++;
    }
    flush();
    return tokens.length ? tokens : [s];
  }

  function renderCueablePart(expr, cuePrefix, cuesOut) {
    const clean = String(expr || "").trim();
    if (!clean) return "";

    const rawTokens = splitTopLevelCueTokens(clean);
    const out = [];

    for (let i = 0; i < rawTokens.length; i++) {
      const tok = rawTokens[i];
      // Check if token is a pure single top-level \frac{NUM}{DEN} -> make numerator & denominator separately cueable!
      if (tok.startsWith("\\frac{")) {
        const num = readBracedGroup(tok, 5);
        if (num && tok[num.endIdx] === "{") {
          const den = readBracedGroup(tok, num.endIdx);
          if (den && den.endIdx === tok.length) {
            const numHtml = renderCueablePart(num.content, cuePrefix, cuesOut);
            const denHtml = renderCueablePart(den.content, cuePrefix, cuesOut);
            out.push(
              '<span class="cue-frac">' +
                '<span class="cue-frac-num">' + numHtml + "</span>" +
                '<span class="cue-frac-bar" aria-hidden="true"></span>' +
                '<span class="cue-frac-den">' + denHtml + "</span>" +
              "</span>"
            );
            continue;
          }
        }
      }

      const cueIdx = cuesOut.length;
      const cueId = cuePrefix + "-c" + cueIdx;
      const isOp = ["=", "+", "−", "-", "±", "∓", "×", "÷", "⇒", "⇔", "≤", "≥", "≠", "<", ">", "\\pm", "\\mp", "\\times", "\\div", "\\le", "\\ge", "\\ne"].includes(tok);
      const label = describeCueForSpeech(tok) || tok;

      // Operators stay inline visually and don't clutter clickable cue list unless alone
      if (isOp && rawTokens.length > 2) {
        out.push('<span class="math-cue-op">' + renderLatexString(tok, false) + "</span>");
        continue;
      }

      cuesOut.push({
        cueId,
        expr: tok,
        label,
        text: label
      });
      out.push(
        '<span class="math-cue-token" data-cue="' + escapeHtml(cueId) +
          '" data-cue-expr="' + escapeHtml(tok) +
          '" data-cue-label="' + escapeHtml(label) +
          '" role="button" tabindex="0" title="انقر لشرح: ' + escapeHtml(label) + '">' +
          renderLatexString(tok, false) +
        "</span>"
      );
    }

    return out.join("");
  }

  function renderCueableFormula(expr, cuePrefix) {
    const clean = String(expr == null ? "" : expr).trim();
    if (!clean) return { html: "", cues: [] };
    const prefix = String(cuePrefix || "f");
    const parts = splitCompoundFormula(clean);
    const cues = [];
    const segsHtml = parts
      .map((p) => '<span class="math-seg math-cue-seg"><bdi dir="ltr">' + renderCueablePart(p, prefix, cues) + "</bdi></span>")
      .join("");
    return { html: segsHtml, cues };
  }

  function renderBlock(expr, opts) {
    const clean = String(expr == null ? "" : expr).trim();
    if (!clean) return "";
    const options = opts || {};
    const parts = splitCompoundFormula(clean);
    const hasArabicWords = /[\u0600-\u06FF]{2,}/.test(clean) && !/\\(frac|sqrt|cbrt|abs|sum|prod|lim|int|begin|ln|log|sin|cos|tan|det|text)/.test(clean);
    const mixedCls = hasArabicWords ? " math-display-mixed" : "";
    const expandBtn =
      '<button type="button" class="math-expand-btn" data-math-expand="' +
      escapeHtml(clean) +
      '" aria-label="توسيع المعادلة" title="توسيع المعادلة">⤢</button>';

    if (options.cuePrefix && !clean.includes("\\begin{")) {
      const cueRes = renderCueableFormula(clean, options.cuePrefix);
      const wrapCls = parts.length > 1 ? " math-display-wrap" : "";
      if (options.returnCues) {
        return {
          html: '<div class="math-display math-display-cueable' + wrapCls + mixedCls + '" dir="ltr" data-cue-prefix="' + escapeHtml(options.cuePrefix) + '">' + expandBtn + cueRes.html + "</div>",
          cues: cueRes.cues
        };
      }
      return '<div class="math-display math-display-cueable' + wrapCls + mixedCls + '" dir="ltr" data-cue-prefix="' + escapeHtml(options.cuePrefix) + '">' + expandBtn + cueRes.html + "</div>";
    }

    if (parts.length > 1) {
      const segsHtml = parts
        .map((p) => '<span class="math-seg"><bdi dir="ltr">' + renderLatexString(p, true) + "</bdi></span>")
        .join("");
      const html = '<div class="math-display math-display-wrap' + mixedCls + '" dir="ltr">' + expandBtn + segsHtml + "</div>";
      return options.returnCues ? { html, cues: [] } : html;
    }
    const html = '<div class="math-display' + mixedCls + '" dir="ltr">' + expandBtn + '<span class="math-seg"><bdi dir="ltr">' + renderLatexString(clean, true) + "</bdi></span></div>";
    return options.returnCues ? { html, cues: [] } : html;
  }

  function renderZoomHtml(expr) {
    const clean = String(expr == null ? "" : expr).trim();
    if (!clean) return "";
    return '<div class="math-zoom-canvas" dir="ltr"><bdi dir="ltr">' + renderLatexString(clean, true) + "</bdi></div>";
  }

  // Dynamically scales down any single formula segment that still exceeds its container width
  function fitAllDisplays(rootEl) {
    if (typeof document === "undefined") return;
    const scope = rootEl && rootEl.querySelectorAll ? rootEl : document;
    const boxes = scope.querySelectorAll(".math-display");
    boxes.forEach((box) => {
      const avail = box.clientWidth - 46; // reserve space for expand icon
      if (avail <= 40) return;
      const segs = box.querySelectorAll(".math-seg");
      segs.forEach((seg) => {
        seg.style.fontSize = "";
        const target = seg.querySelector(".katex") || seg.querySelector("bdi") || seg;
        const needed = target.scrollWidth || seg.scrollWidth;
        if (needed > avail && needed > 0) {
          const ratio = Math.max(0.56, Math.min(1, (avail / needed) * 0.96));
          seg.style.fontSize = Math.round(ratio * 100) + "%";
        }
      });
    });
  }

  function renderInlineMath(expr) {
    const clean = String(expr == null ? "" : expr).trim();
    if (!clean) return "";
    return '<bdi class="math-inline" dir="ltr">' + renderLatexString(clean, false) + "</bdi>";
  }

  // Wraps raw inline symbols, negative numbers, and simple fractions in RTL text
  // when author omitted explicit \( ... \) delimiters
  function wrapResidualMathInProse(text) {
    if (!text) return "";
    const pattern = /(ℕ|ℤ|ℚ|ℝ|𝕊|𝕀|∅|∞|⇒|⇔|≤|≥|≠|∈|∉|⊂|∩|∪|Δ|Σ|Π|π|√\d+|∛\d+|[−-]\d+(?:\.\d+)?(?:\^\{[^}]+\}|\^\d+)?|\b\d+\/\d+\b|\bq\s*≠\s*0\b)/g;
    let last = 0;
    let out = "";
    let m;
    while ((m = pattern.exec(text)) !== null) {
      if (m.index > last) out += escapeHtml(text.slice(last, m.index));
      const token = m[0];
      out += renderInlineMath(token);
      last = pattern.lastIndex;
    }
    if (last < text.length) out += escapeHtml(text.slice(last));
    return out;
  }

  function renderInlineText(text) {
    const raw = String(text == null ? "" : text);
    if (!raw) return "";
    const re = /\\\(([\s\S]*?)\\\)/g;
    let last = 0;
    let out = "";
    let match;
    while ((match = re.exec(raw)) !== null) {
      if (match.index > last) {
        out += wrapResidualMathInProse(raw.slice(last, match.index));
      }
      out += renderInlineMath(match[1]);
      last = re.lastIndex;
    }
    if (last < raw.length) {
      out += wrapResidualMathInProse(raw.slice(last));
    }
    return out;
  }

  function renderFormulaOption(raw) {
    const clean = String(raw == null ? "" : raw).trim();
    if (!clean) return "";
    const hasArabic = /[\u0600-\u06FF]/.test(clean);
    if (hasArabic && !clean.includes("\\(")) {
      return renderInlineText(clean);
    }
    if (clean.includes("\\(")) {
      return renderInlineText(clean);
    }
    return renderInlineMath(clean);
  }

  // Converts simple keypad input string into crisp preview HTML
  function renderKeypadPreview(expr) {
    const clean = String(expr == null ? "" : expr).trim();
    if (!clean) return '<span class="kp-placeholder">معاينة المعادلة ستظهر هنا…</span>';
    return renderInlineMath(clean);
  }

  window.MASAR_TEX = {
    escapeHtml,
    toLatex,
    parseMathTokens,
    isBalancedBraces,
    splitCompoundFormula,
    describeCueForSpeech,
    splitTopLevelCueTokens,
    renderCueableFormula,
    renderBlock,
    renderZoomHtml,
    fitAllDisplays,
    renderInlineMath,
    renderInlineText,
    renderFormulaOption,
    renderKeypadPreview
  };
})();
