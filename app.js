// Simple quiz app — parses doc.md and shows one question per page

// show runtime errors inside the app for easier debugging
function showError(err){
  try{
    const app = document.getElementById('app');
    const message = (err && err.message) ? err.message : String(err);
    if(app) app.innerHTML = `<div class="card">Error: ${escapeHtml(message)}</div>`;
    console.error(err);
  }catch(e){ console.error(e); }
}
window.addEventListener('error', (e)=>{ showError(e.error || e.message || e); });
window.addEventListener('unhandledrejection', (e)=>{ showError(e.reason || e); });

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function(){ try{ init(); } catch(err){ showError(err); } });
} else {
  try{ init(); } catch(err){ showError(err); }
}

async function init(){
  try{
    const app = document.getElementById('app');
    if(app) app.innerHTML = '<div class="card">Fetching doc.md...</div>';
    const res = await fetch('doc.md');
    if(!res.ok) throw new Error('Could not fetch doc.md');
    let md = await res.text();
    // strip BOM if present
    md = md.replace(/^\uFEFF/, '');
    const questions = parseMarkdown(md);
    window.quizQuestions = questions;
    // extract top-level H1 title and the H1 body (text until the first H2)
    function extractH1(text){
      if(!text) return '';
      const lines = text.split(/\r?\n/);
      for(const line of lines){
        const m = line.match(/^\s*#\s+(.+?)\s*$/);
        if(m) return m[1].trim();
      }
      // fallback: any heading with one or more #'s
      for(const line of lines){
        const m = line.match(/^\s*#+\s+(.+?)\s*$/);
        if(m) return m[1].trim();
      }
      return '';
    }
    function extractH1Body(text){
      if(!text) return '';
      const lines = text.split(/\r?\n/);
      let start = -1;
      for(let i=0;i<lines.length;i++){
        if(/^\s*#\s+/.test(lines[i])){ start = i; break; }
      }
      if(start < 0) return '';
      const out = [];
      for(let j=start+1;j<lines.length;j++){
        if(/^\s*##\s+/.test(lines[j])) break; // stop at next H2
        out.push(lines[j]);
      }
      return out.join('\n').trim();
    }
    let startTitle = extractH1(md);
    // fallback: use first non-empty line if no H1 found
    if(!startTitle){
      const firstLine = md.split(/\r?\n/).find(l=>l && l.trim());
      if(firstLine) startTitle = firstLine.trim().replace(/^#+\s*/,'');
    }
    const startContent = extractH1Body(md);
    console.log('startTitle:', startTitle);
    // ensure a persistent debug banner outside the app container so it's not
    // cleared by renderUI; this helps diagnose "Loading..." issues in-browser
    try{
      let debugEl = document.getElementById('quiz-debug');
      if(!debugEl){
        debugEl = document.createElement('div');
        debugEl.id = 'quiz-debug';
        debugEl.style.cssText = 'position:fixed;bottom:8px;right:8px;background:#fff;padding:6px;border:1px solid #ccc;font-size:12px;z-index:9999';
        document.body.insertBefore(debugEl, document.body.firstChild);
      }
      debugEl.textContent = `Parsed ${questions.length} questions`;
      if(questions.length>0){
        try{ debugEl.textContent += ' — first: ' + (questions[0].title || '[no title]'); }catch(e){}
      }
      if(startTitle) debugEl.textContent += ' | start: ' + startTitle;
      if(startContent) debugEl.textContent += ' | startContent:' + (startContent.length>40? startContent.slice(0,40)+'…': startContent);
      console.log('Parsed questions:', questions.length, questions[0]||null);
      // hide debug banner in the UI
      debugEl.style.display = 'none';
    }catch(e){ console.error('debug banner error', e); }

    renderUI(questions, startTitle, startContent);
  }catch(err){
    showError(err);
  }
}

function parseMarkdown(md){
  const questions = [];
  // find indices of all question headers
  const headerRe = /^##\s*Question\s*\d+/gim;
  const headers = [];
  let m;
  while((m = headerRe.exec(md)) !== null){ headers.push(m.index); }
  if(headers.length===0) return questions;
  for(let h=0; h<headers.length; h++){
    const start = headers[h];
    const end = (h+1 < headers.length) ? headers[h+1] : md.length;
    const block = md.slice(start, end);
    const titleMatch = block.match(/^##\s*(.+)/m);
    const title = titleMatch ? titleMatch[1].trim() : 'Question';
    const q = {id:'', title: title, raw:[], answers:{A:'',B:''}, correct:'', explanation:''};

    // helper to get a section after a heading
    function getSection(block, headingRegex){
      const si = block.search(headingRegex);
      if(si<0) return '';
      // slice after the heading line
      const after = block.slice(si);
      const rest = after.replace(/^.*\n/, '');
      const nextHeader = rest.search(/^###\s|^##\s/m);
      return nextHeader>=0 ? rest.slice(0,nextHeader).trim() : rest.trim();
    }

    const answersSection = getSection(block, /###\s*Answers/i);
    if(answersSection){
      const findAnswer = (letter) => {
        const headerRe = new RegExp('####\\s*(?:Answer\\s*)?'+letter, 'i');
        const idx = answersSection.search(headerRe);
        if(idx < 0) return '';
        const sub = answersSection.slice(idx);
        // find next header (another answer or a higher-level section) after the current one
        const nextRel = sub.slice(1).search(/^(?:####\s*(?:Answer\s*)?[AB]|###\s|##\s)/im);
        const block = nextRel >= 0 ? sub.slice(0, nextRel+1) : sub;
        // remove the header line
        const content = block.replace(new RegExp('^####\\s*(?:Answer\\s*)?'+letter+'[\r\n]*','i'), '').trim();
        return content.replace(/^```\s*/,'').replace(/```\s*$/,'').trim();
      };
      q.answers.A = findAnswer('A') || '';
      q.answers.B = findAnswer('B') || '';
      // fallback: fenced code blocks
      if((!q.answers.A || !q.answers.B)){
        const fences = Array.from(answersSection.matchAll(/```([\s\S]*?)```/g)).map(x=>x[1].trim());
        if(fences.length>=1 && !q.answers.A) q.answers.A = fences[0];
        if(fences.length>=2 && !q.answers.B) q.answers.B = fences[1];
      }
      // simple reliable extraction: locate '#### Answer A' and '#### Answer B' and slice between them
      const aIdx = answersSection.search(/####\s*Answer\s*A/i);
      const bIdx = answersSection.search(/####\s*Answer\s*B/i);
      if(aIdx >= 0 && bIdx > aIdx){
        q.answers.A = answersSection.slice(aIdx, bIdx).replace(/^####\s*Answer\s*A\s*/i,'').trim();
        const corrIdx = answersSection.search(/###\s*Correct answer/i);
        const bEnd = corrIdx > bIdx ? corrIdx : answersSection.length;
        q.answers.B = answersSection.slice(bIdx, bEnd).replace(/^####\s*Answer\s*B\s*/i,'').trim();
        // strip surrounding fenced code markers if present
        q.answers.A = q.answers.A.replace(/```/g,'').trim();
        q.answers.B = q.answers.B.replace(/```/g,'').trim();
      } else {
        // fallback: fenced code blocks or inline forms
        const fences = (answersSection.match(/```[\s\S]*?```/g) || []).map(s=>s.replace(/```/g,'').trim());
        if(fences.length>=1) q.answers.A = fences[0];
        if(fences.length>=2) q.answers.B = fences[1];
        if(!q.answers.A){ const la = answersSection.match(/^A[)\.\-]\s*(.*)$/im); if(la) q.answers.A = la[1].trim(); }
        if(!q.answers.B){ const lb = answersSection.match(/^B[)\.\-]\s*(.*)$/im); if(lb) q.answers.B = lb[1].trim(); }
      }
    }

    const rawPart = block.split(/###\s*Answers/i)[0];
    q.raw = rawPart.split(/\r?\n/).slice(1).map(s=>s);

    // extract Correct answer and Explanation sections
    try{
      const correctSection = getSection(block, /###\s*Correct answer/i);
      if(correctSection){
        const cm = correctSection.match(/[AB]/i);
        if(cm) q.correct = cm[0].toUpperCase();
        else q.correct = correctSection.trim().charAt(0).toUpperCase();
      }
    }catch(e){ /* ignore parse issues */ }
    try{
      const exp = getSection(block, /###\s*Explanation/i);
      if(exp){ q.explanation = exp.replace(/^```\s*/,'').replace(/```\s*$/,'').trim(); }
    }catch(e){ /* ignore */ }

    questions.push(q);
  }
  return questions;
}

function renderUI(questions, startTitle, startContent){
  const app = document.getElementById('app');
  if(!questions.length){
    app.innerHTML = '<div class="card">No questions found in doc.md</div>';
    return;
  }
  let idx = 0;
  const stats = {correct:0, wrong:0};
  // If a start title or content is provided, render a start screen first
  if((startTitle && startTitle.trim()) || (startContent && startContent.trim())){
    app.innerHTML = '';
    const card = elt('div','card');
    if(startTitle && startTitle.trim()){
      const h = document.createElement('h1'); h.textContent = startTitle; card.appendChild(h);
    }
    if(startContent && startContent.trim()){
      const frag = renderMarkdownAsNodes(startContent);
      card.appendChild(frag);
    }
    const p = document.createElement('p'); p.textContent = 'Press Start to begin the quiz.'; p.style.marginTop = '12px'; card.appendChild(p);
    const startBtn = elt('button','btn primary'); startBtn.textContent = 'Start Quiz';
    startBtn.addEventListener('click', ()=>{ showQuestion(0); });
    card.appendChild(startBtn);
    app.appendChild(card);
    return; // wait for user to start
  }
  function showQuestion(n){
    const q = questions[n];
    app.innerHTML = '';
    const card = elt('div','card');
    // small logo placed on the right side of each question card
    try{
      const cardLogo = document.createElement('img');
      cardLogo.src = 'zephyr_logo.png';
      cardLogo.alt = 'Zephyr Logo';
      cardLogo.className = 'card-logo';
      card.appendChild(cardLogo);
    }catch(e){}
    const header = elt('div');
    header.innerHTML = `<h2>${escapeHtml(q.title)}</h2>`;
    card.appendChild(header);
    // question body (raw) - render to DOM nodes to avoid injecting HTML into code blocks
    if(q.raw && q.raw.join('').trim()){
      const frag = renderMarkdownAsNodes(q.raw.join('\n'));
      card.appendChild(frag);
    }

    const answers = elt('div','answers');
    ['A','B'].forEach(letter=>{
      const item = elt('div','item');
      const radio = document.createElement('input');
      radio.type='radio'; radio.name='answer'; radio.value=letter;
      item.appendChild(radio);
      const label = elt('span','letter'); label.textContent = letter; label.style.cssText = 'font-weight:600;margin:0 8px 0 6px';
      item.appendChild(label);
      const content = elt('div','content');
      const ansText = q.answers[letter] || '';
        // If multi-line, decide whether it's output (plain lines) or code.
        if(ansText.indexOf('\n')>=0 && ansText.length>10){
          const isLikelyOutput = (text) => {
            const lines = text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
            if(lines.length===0) return false;
            // consider plain output: short uppercase words or simple text without code chars
            return lines.every(ln => /^[A-Za-z0-9\s\.,:\-"'()]+$/.test(ln) && ln.length<=120);
          };
          const pre = document.createElement('pre');
          const codeEl = document.createElement('code');
          codeEl.textContent = ansText;
          if(isLikelyOutput(ansText)){
            // render as plain answer output (as normal paragraphs, not code)
            const outDiv = elt('div','answer-plain');
            const lines = ansText.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
            outDiv.innerHTML = lines.map(l => `<p>${escapeHtml(l)}</p>`).join('');
            content.appendChild(outDiv);
          } else {
            // treat as code and allow syntax highlighting
            codeEl.className = 'language-c';
            pre.appendChild(codeEl);
            content.appendChild(pre);
          }
        } else {
          content.innerHTML = markdownToHtml(ansText);
        }
      // make clicking the content select the radio
      content.addEventListener('click',()=>{ radio.checked = true; });
      item.appendChild(content);
      answers.appendChild(item);
    });
    card.appendChild(answers);

    const submit = elt('button','btn primary'); submit.textContent='Submit answer';
    const controls = elt('div','controls');
    controls.appendChild(submit);
    card.appendChild(controls);

    const result = elt('div','result'); card.appendChild(result);
    const explainBox = elt('div','explain'); explainBox.style.display='none';
    card.appendChild(explainBox);

    submit.addEventListener('click',()=>{
      // prevent double-submits: disable submit immediately
      if(submit.disabled) return;
      submit.disabled = true;
      const choice = card.querySelector('input[name=answer]:checked');
      if(!choice){ alert('Please select an answer'); submit.disabled = false; return; }
      const val = choice.value;
      const ok = val===q.correct;
      // update stats (only once per question because submit is disabled after)
      if(ok) stats.correct += 1; else stats.wrong += 1;
      result.textContent = ok ? 'Correct!' : `Wrong — correct answer is ${q.correct}`;
      result.style.color = ok ? getComputedStyle(document.documentElement).getPropertyValue('--success') : getComputedStyle(document.documentElement).getPropertyValue('--danger');
      // disable inputs
      card.querySelectorAll('input[name=answer]').forEach(i=>i.disabled=true);

      // show two options, but only once
      if(!controls.querySelector('.btn-quiz-next')){
        const nextBtn = elt('button','btn ghost btn-quiz-next'); nextBtn.textContent = 'Next question';
        const explainBtn = elt('button','btn btn-quiz-explain'); explainBtn.textContent = 'See explanation';
        controls.appendChild(nextBtn); controls.appendChild(explainBtn);

        nextBtn.addEventListener('click',()=>{
          if(n+1 < questions.length){ showQuestion(n+1); } else {
            // show summary with stats
            app.innerHTML = '';
            const card = elt('div','card center');
            card.innerHTML = `<h2>Quiz complete</h2><p>You finished all questions.</p><p>Correct: <strong>${stats.correct}</strong></p><p>Wrong: <strong>${stats.wrong}</strong></p>`;
            const restart = elt('button','btn'); restart.textContent = 'Restart quiz';
            restart.addEventListener('click',()=>{ stats.correct = 0; stats.wrong = 0; showQuestion(0); });
            card.appendChild(restart);
            app.appendChild(card);
          }
        });
        explainBtn.addEventListener('click',()=>{
          explainBox.innerHTML = markdownToHtml(q.explanation || 'No explanation provided.');
          explainBox.style.display = '';
          explainBtn.disabled = true;
        });
      }
    });

    app.appendChild(card);
    // Ensure code elements contain only text (decode any HTML entities), then highlight
    try{
      const codes = Array.from(card.querySelectorAll('pre code'));
      codes.forEach(el=>{
        try{
          // decode any HTML entities currently in innerHTML
          const tmp = document.createElement('textarea');
          tmp.innerHTML = el.innerHTML;
          const decoded = tmp.value;
          // set as textContent to avoid unescaped HTML
          el.textContent = decoded;
        }catch(e){}
      });
      // Only highlight code blocks that declare a language (avoid styling answer-output)
      if(window.hljs){ codes.filter(el=>/(^|\s)language-/.test(el.className)).forEach(el=>hljs.highlightElement(el)); }
    }catch(e){}
  }
  showQuestion(idx);
}

// small helpers
function elt(tag,cls){const e=document.createElement(tag); if(cls) e.className=cls; return e}
function escapeHtml(s){return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function markdownToHtml(md){ if(!md) return ''; // minimal: handle fenced code blocks and simple formatting
  // Extract fenced code blocks and replace them with placeholders so we can
  // safely escape non-code text without escaping the code HTML.
  const codeBlocks = [];
  const placeholder = (i) => `@@CODEBLOCK${i}@@`;
  const withPlaceholders = md.replace(/```(?:\w+)?\n([\s\S]*?)```/g, function(_, code){
    const idx = codeBlocks.push(code) - 1;
    // ensure code block is isolated with blank lines so splitting preserves it
    return '\n\n' + placeholder(idx) + '\n\n';
  });

  // Escape the remaining text
  let esc = escapeHtml(withPlaceholders);
  // Convert markdown links [text](url) into clickable anchors
  esc = esc.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function(_, text, url){
    const safeText = text; // already escaped by escapeHtml
    const safeUrl = escapeHtml(url).replace(/"/g,'&quot;');
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeText}</a>`;
  });
  // restore code block HTML (already escaped inside)
  codeBlocks.forEach((code, i)=>{
    const codeHtml = '<pre><code class="language-c">'+escapeHtml(code)+'</code></pre>';
    esc = esc.replace(placeholder(i), codeHtml);
  });

  // simple formatting: bold and paragraphs — but preserve code block contents
  const withBold = esc.replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>');
  // split into segments where code blocks are kept as separate segments
  const segments = withBold.split(/(<pre><code[\s\S]*?<\/code><\/pre>)/g);
  const out = segments.map(seg=>{
    if(/^<pre><code[\s\S]*<\/code><\/pre>$/.test(seg)){
      return seg; // keep code block untouched
    }
    // otherwise convert paragraphs/newlines to HTML
    return seg.split(/\n{2,}/).map(p=>p.replace(/\n/g,'<br/>')).map(p=>`<p>${p}</p>`).join('');
  }).join('');
  return out;
}

// Render markdown to DOM nodes, creating safe pre/code elements for fenced blocks
function renderMarkdownAsNodes(md){
  const frag = document.createDocumentFragment();
  if(!md) return frag;
  let lastIndex = 0;
  const re = /```(?:\w+)?\n([\s\S]*?)```/g;
  let m;
  while((m = re.exec(md)) !== null){
    const before = md.slice(lastIndex, m.index);
    if(before && before.trim()){
      const div = document.createElement('div');
      div.innerHTML = markdownToHtml(before);
      frag.appendChild(div);
    }
    const code = m[1];
    const pre = document.createElement('pre');
    const codeEl = document.createElement('code');
    codeEl.className = 'language-c';
    codeEl.textContent = code;
    pre.appendChild(codeEl);
    frag.appendChild(pre);
    lastIndex = re.lastIndex;
  }
  const rest = md.slice(lastIndex);
  if(rest && rest.trim()){
    const div = document.createElement('div');
    div.innerHTML = markdownToHtml(rest);
    frag.appendChild(div);
  }
  return frag;
}
