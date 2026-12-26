import {money,paise,amountInput,CATEGORIES,UNITS,validate,stats,opportunities,ambiguousLatestCount,duplicateOf,evidenceSave,csv,encodeBackup,inspectBackup,restoreBackup} from "./core.js";
import {SAMPLE_LEDGER,SAMPLE_DRAFT,SAMPLE_DUPLICATE,SAMPLE_TEXT,blank} from "./fixtures.js";
import {comparisonSpeech,NARRATION_LANGUAGES} from "./insight-speech.js";
import {shoppingCatalog,planSummary,shoppingPlanText,MAX_PLAN_ROWS} from "./next-shop.js";
import {evidenceTour} from "./evidence-tour.js";
import {translationInput,translationSelection,createTranslationGate} from "./translation-state.js";
import {localWav} from "./audio.js";
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const languages={"en-IN":"English","hi-IN":"Hindi · हिन्दी","pa-IN":"Punjabi · ਪੰਜਾਬੀ","bn-IN":"Bengali · বাংলা","ta-IN":"Tamil · தமிழ்","te-IN":"Telugu · తెలుగు","mr-IN":"Marathi · मराठी","gu-IN":"Gujarati · ગુજરાતી","kn-IN":"Kannada · ಕನ್ನಡ","ml-IN":"Malayalam · മലയാളം","od-IN":"Odia · ଓଡ଼ିଆ"};
const opts=(items,selected)=>items.map(x=>`<option value="${esc(x)}"${x===selected?" selected":""}>${esc(x)}</option>`).join("");
const langOpts=(includeEnglish=false)=>Object.entries(languages).filter(([k])=>includeEnglish||k!=="en-IN").map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join("");
let key="",operation=0,toastTimer,voiceCapture=null,voiceFile=null,voiceEpoch=0,narrationEpoch=0,narrationSelection=null,narrationUrl=null,backupEpoch=0;
const state={mode:"demo",tab:"overview",ledgers:{demo:structuredClone(SAMPLE_LEDGER),personal:[]},budgets:{demo:400000,personal:500000},draft:null,openDetail:null,pendingBackup:null,plans:{demo:[],personal:[]}};
const ledger=()=>state.ledgers[state.mode];
const budget=()=>state.budgets[state.mode];
const demo=()=>state.mode==="demo";
const translationGate=createTranslationGate();
const planRows=()=>state.plans[state.mode];
function toast(s){const el=$("#notice");el.textContent=s;el.classList.remove("hidden");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add("hidden"),5000);}
function dateLabel(s){return new Date(s+"T00:00:00Z").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});}
function range(rows){const dates=rows.map(r=>r.date).sort();if(!dates.length)return "All reviewed receipts";return dateLabel(dates[0])+" – "+dateLabel(dates.at(-1));}
function table(rows){
 if(!rows.length)return `<div class="empty"><h3>Nothing saved yet</h3><p>Add a receipt and confirm its printed totals to start seeing insights.</p><button class="button primary" data-action="add">＋ Add receipt</button></div>`;
 return `<div class="table-wrap"><table class="receipt-table"><thead><tr><th>Merchant</th><th>Date</th><th>Line items</th><th>Amount</th><th>Review</th><th><span class="hidden">Action</span></th></tr></thead><tbody>${[...rows].sort((a,b)=>b.date.localeCompare(a.date)).map(r=>`<tr><td><div class="merchant-cell"><span class="receipt-icon" aria-hidden="true">▤</span><div><strong>${esc(r.merchant)}</strong><small>${esc(r.reference||"No reference")} · ${esc(r.sourceMode)}</small></div></div></td><td>${esc(dateLabel(r.date))}</td><td>${r.items.length}</td><td class="money">${esc(money(r.total))}</td><td><span class="pill ${r.evidenceWarnings?.length?"warn":""}">${r.evidenceWarnings?.length?"Manual review":"✓ Reconciled"}</span></td><td><button class="table-link" data-action="detail" data-id="${esc(r.id)}">View ↗</button></td></tr>`).join("")}</tbody></table></div>`;
}
function banner(){
 return demo()?`<div class="banner"><span class="pill">SAMPLE DATA</span><span>Fictional Indian household receipts. Explore the evidence tour and planner with no key. Live calls are always opt-in.</span><button class="text-button" data-action="guide">How it works ↗</button></div>`:`<div class="banner"><span class="pill">PERSONAL</span><span>Session-only ledger. Enter only receipts you may use; redact sensitive details before any live request.</span><button class="text-button" data-action="backup">Local backup ↗</button></div>`;
}
function insightCard(o,index){
 return `<article class="opportunity"><div><strong>${esc(o.label)}</strong><p>${esc(money(o.latestUnit))} / ${esc(o.unit)} now · ${esc(money(o.earlierUnit))} earlier</p></div><div class="gain">${esc(money(o.difference))}</div><details><summary>See receipt evidence &amp; calculation</summary><div class="proof"><p><strong>Latest</strong> · ${esc(o.latest.receipt.merchant)}, ${esc(dateLabel(o.latest.receipt.date))}<br><q>${esc(o.latest.item.evidence||"Manually verified")}</q></p><p><strong>Earlier</strong> · ${esc(o.earlier.receipt.merchant)}, ${esc(dateLabel(o.earlier.receipt.date))}<br><q>${esc(o.earlier.item.evidence||"Manually verified")}</q></p><p>Latest line ${esc(money(o.latest.item.amount))} − (earlier line ${esc(money(o.earlier.item.amount))} × ${esc(o.quantity)} ÷ ${esc(o.earlier.item.quantity)}), rounded to paise = <strong>${esc(money(o.difference))}</strong>. Earlier rate may no longer be available. Not actual savings.</p><button class="table-link" data-action="detail" data-id="${esc(o.latest.receipt.id)}">Open latest receipt ↗</button><button class="table-link" data-action="detail" data-id="${esc(o.earlier.receipt.id)}">Open earlier receipt ↗</button></div></details><button class="text-button listen-link" data-action="listen" data-index="${index}" aria-label="Listen to comparison for ${esc(o.label)}"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M16 9a4 4 0 010 6m3-8a7 7 0 010 10"/></svg> Listen to this comparison</button></article>`;
}
function overview(){
 const s=stats(ledger(),budget()), op=opportunities(ledger()), ambiguous=ambiguousLatestCount(ledger()), saved=op.reduce((a,o)=>a+o.difference,0), max=Math.max(1,...Object.values(s.by));
 return `<section class="hero"><div><p class="eyebrow">SPENDING INTELLIGENCE</p><h1>See where every rupee goes.</h1><p class="subtitle">From scattered receipts to clear, evidence-backed decisions.</p></div><div class="hero-date">${esc(range(ledger()))}</div></section>${banner()}
 ${demo()?`<section class="judge-banner"><div><p class="small-label">START HERE · NO KEY REQUIRED</p><h2>From receipt to smarter next shop.</h2><p>Explore five real Sarvam smoke results, then practice with a fictional receipt and price plan.</p></div><button class="button primary" data-action="tour">Explore the evidence tour ↗</button></section>`:""}
 <section class="metrics" aria-label="Key spending metrics">
 <article class="card metric primary-metric"><span class="metric-title">Reviewed spending</span><div class="metric-value">${esc(money(s.total))}</div><div class="metric-foot">${s.receiptCount} receipts · ${s.items} line items</div></article>
 <article class="card metric"><span class="metric-title">Budget ${s.remaining<0?"exceeded":"remaining"}</span><div class="metric-value">${esc(money(Math.abs(s.remaining)))}</div><div class="metric-foot">of ${esc(money(budget()))} session budget</div></article>
 <article class="card metric"><span class="metric-title">Historical price difference</span><div class="metric-value">${esc(money(saved))}</div><div class="metric-foot"><strong>${op.length} comparable items</strong> · not actual savings</div></article>
 </section>
 <div class="grid"><section class="card"><div class="section-head"><div><p class="small-label">SPENDING BREAKDOWN</p><h2>Where it went</h2><p>Printed line items by category</p></div><span class="pill">INR</span></div>
 <div aria-label="Spending by category">${Object.entries(s.by).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<div class="bar-row"><span>${esc(c)}</span><progress value="${v}" max="${max}" aria-label="${esc(c)} ${esc(money(v))}"></progress><span>${esc(money(v))}</span></div>`).join("")}</div>
 <p class="chart-note">Includes reviewed line amounts before receipt-level tax, discounts and fees. Not a monthly estimate.</p><div class="budget-line"><div><strong>Session budget</strong><br><span class="fine-print">Applies to all displayed receipts</span></div><div class="budget-input"><label for="budget">₹</label><input id="budget" inputmode="decimal" value="${esc(amountInput(budget()))}" aria-label="Session budget rupees"><button class="button secondary small" data-action="budget-save">Set</button></div></div></section>
 <section class="card"><div class="section-head"><div><p class="small-label">SMARTER REPEAT PURCHASES</p><h2>What changed?</h2><p>Latest vs lower earlier prices, same reviewed item &amp; unit.</p></div><span class="pill">Evidence-first</span></div>
 ${op.length?op.slice(0,5).map(insightCard).join(""):`<div class="empty"><h3>No comparable price changes</h3><p>Add multiple dated receipts with the same product identity and unit.</p></div>`}
 ${ambiguous?`<p class="chart-note" role="status">${ambiguous} product ${ambiguous===1?"has":"have"} multiple observations on the latest date. No arbitrary latest-price comparison is shown; browse actual references in Next shop.</p>`:""}
 <button class="button primary small" data-action="planner">Plan your next shop ↗</button>
 ${op.length?`<button class="button secondary small" data-action="checklist">↓ Historical price checklist</button><div class="translate-row"><label for="language" class="small-label">Explain in</label><select id="language">${langOpts()}</select><button class="button secondary small" data-action="translation">Translate with Sarvam</button></div><details class="translation-preview"><summary>Review the exact text sent</summary><p class="helper">Target: <strong id="translationTarget">Hindi · हिन्दी</strong>. Only complete price comparisons that fit the request limit are included.</p><pre id="translationPreview">${esc(translationInput(op))}</pre></details><label class="check-label"><input type="checkbox" id="translationConsent"> I may send this exact text to Sarvam in the selected language once using my own credits.</label><p id="translationStatus" role="status" class="status-text translation-status"></p><div id="translated" role="status" class="hidden"></div>`:""}
 </section></div>
 <section class="card table-card"><div class="section-head"><div><p class="small-label">RECEIPT LIBRARY</p><h2>Recent receipts</h2><p>Only reconciled and confirmed receipts affect the dashboard.</p></div><button class="button secondary small" data-action="receipts">All receipts ↗</button></div>${table(ledger().slice(-5))}</section>`;
}
function receipts(){return `<section class="hero"><div><p class="eyebrow">EVIDENCE LIBRARY</p><h1>Receipts</h1><p class="subtitle">Your reviewed sources, ready to revisit.</p></div><div class="button-row"><button class="button secondary" data-action="export">↓ Export CSV</button>${demo()?"":`<button class="button secondary" data-action="backup">Backup / restore</button>`}<button class="button primary" data-action="add">＋ Add receipt</button></div></section>${banner()}<section class="card"><div class="section-head"><div><h2>${ledger().length} reviewed receipts</h2><p>${esc(range(ledger()))}</p></div><span class="pill">Session only</span></div>${table(ledger())}</section>`;}
function planSummaryMarkup(summary){
 const partial=!summary.complete;
 return `<div class="plan-metric"><span>Entered shelf subtotal${partial?" · partial":""}</span><strong>${esc(money(summary.quoteTotal))}</strong><small>${summary.quoted} of ${summary.planned} planned lines quoted${partial?"; missing/invalid lines excluded":""}</small></div><div class="plan-metric"><span>Session budget remaining</span><strong>${esc(money(summary.remaining))}</strong><small>After reviewed purchases only</small></div><div class="plan-metric ${summary.after<0?"plan-over":""}"><span>Remaining if quoted amounts are paid</span><strong>${esc(money(summary.after))}</strong><small>${partial?"Partial estimate: unquoted lines and other charges excluded":"Estimate before other charges"}</small></div>`;
}
function planLineMarkup(line){
 if(!line.entry)return `<p class="error-text">${esc(line.errors.join(" "))} Remove this row or restore the matching receipt.</p>`;
 const b=line.entry.best;
 return `<div class="plan-reference"><div><small>LOWEST RECORDED REFERENCE</small><strong>${esc(money(line.entry.unitPrice))} / ${esc(line.entry.unit)}</strong><p>${esc(b.receipt.merchant)} · ${esc(dateLabel(b.receipt.date))} · ${esc(b.item.quantity)} ${esc(b.item.unit)} for ${esc(money(b.item.amount))}</p></div><button class="text-button" data-action="detail" data-id="${esc(b.receipt.id)}">View receipt ↗</button></div>
 ${line.errors.length?`<p class="error-text">${esc(line.errors.join(" "))}</p>`:""}
 ${line.historical!==null?`<p class="plan-comparison">Historical equivalent for your quantity: <strong>${esc(money(line.historical))}</strong>${line.comparison===null?" · enter the observed shelf quote to compare":line.comparison>0?` · quote is <strong>${esc(money(line.comparison))} above</strong> reference`:line.comparison<0?` · quote is <strong>${esc(money(-line.comparison))} below</strong> reference`:" · quote matches historical reference"}.</p>`:""}`;
}
function planner(){
 const rows=planRows(),summary=planSummary(rows,ledger(),budget()),available=summary.catalog.filter(c=>!rows.some(r=>r.key===c.key));
 return `<section class="hero day2-hero"><div><p class="eyebrow">NEXT SHOP · LOCAL PLANNER</p><h1>Shop with evidence.</h1><p class="subtitle">Compare a shelf quote you observe with your own reviewed historical receipts.</p></div><button class="button secondary" data-action="overview">Back to overview</button></section>${banner()}
 <section class="card"><div class="section-head"><div><p class="small-label">PLANNED CART</p><h2>Estimate before you buy.</h2><p>No market-price predictions. Your quotes stay on this device, and this never changes actual spending.</p></div><span class="pill">No key required</span></div><div id="planTotals" class="plan-metrics" aria-live="polite">${planSummaryMarkup(summary)}</div>
 <p class="chart-note">Enter the entire shelf line price for your selected quantity of the exact same product and unit. Historical equivalents use integer-paise rounding before receipt-wide fees, tax and discounts; check current availability and all charges before purchase.</p>
 ${demo()?`<button class="button secondary small" data-action="plan-example" ${rows.length?"disabled":""}>Load fictional shopping plan</button>`:""}
 <div class="plan-add"><div><label for="planProduct">Add a reviewed product</label><select id="planProduct" ${available.length?"":"disabled"}>${available.length?available.map(c=>`<option value="${esc(c.key)}">${esc(c.label)} · ${esc(c.unit)}</option>`).join(""):`<option>No more reviewed products available</option>`}</select></div><button class="button primary" data-action="plan-add" ${!available.length||rows.length>=MAX_PLAN_ROWS?"disabled":""}>＋ Add to plan</button></div>
 ${!rows.length?`<div class="empty"><h3>${summary.catalog.length?"Your plan is empty":"No reviewed products yet"}</h3><p>${summary.catalog.length?"Select a receipt-backed product above. Enter only the quote you actually observe.":"Add a reviewed receipt first to get exact historical price references."}</p>${summary.catalog.length?"":`<button class="button primary" data-action="add">＋ Add receipt</button>`}</div>`:rows.map((row,i)=>`<article class="card plan-row"><header><div><strong>${esc(summary.lines[i]?.entry?.label??"Unavailable reviewed product")}</strong><p class="helper">Exact product and unit: ${esc(summary.lines[i]?.entry?.unit??"unknown")}</p></div><button class="text-button danger-action" data-action="plan-remove" data-index="${i}" aria-label="Remove ${esc(summary.lines[i]?.entry?.label??"unavailable product")} from plan">Remove</button></header><div class="plan-fields"><div><label for="planQty${i}">Planned quantity (${esc(summary.lines[i]?.entry?.unit??"unit")})</label><input id="planQty${i}" inputmode="decimal" value="${esc(row.quantityRaw)}" maxlength="10" aria-label="Planned quantity for ${esc(summary.lines[i]?.entry?.label??"unavailable product")}" aria-describedby="planResult${i}" aria-invalid="${summary.lines[i].quantity===null}" data-plan-field="quantityRaw" data-index="${i}"></div><div><label for="planQuote${i}">Observed shelf line quote ₹</label><input id="planQuote${i}" inputmode="decimal" placeholder="Optional" value="${esc(row.quoteRaw)}" maxlength="16" aria-label="Observed shelf line quote for ${esc(summary.lines[i]?.entry?.label??"unavailable product")}" aria-describedby="planResult${i}" aria-invalid="${!!summary.lines[i].quoteRaw&&summary.lines[i].quote===null}" data-plan-field="quoteRaw" data-index="${i}"></div></div><div id="planResult${i}" class="plan-result">${planLineMarkup(summary.lines[i])}</div></article>`).join("")}
 <div class="button-row"><button class="button secondary" data-action="plan-export" ${!rows.length?"disabled":""}>↓ Download shopping plan</button><button class="text-button danger-action" data-action="plan-clear" ${!rows.length?"disabled":""}>Clear plan</button></div><p class="helper">Session-only, separate from your receipt backup; export the plan if you want to keep it. A price difference is not actual money saved.</p></section>`;
}
function updatePlan(){
 if(state.tab!=="planner"||!$("#planTotals"))return;
 const summary=planSummary(planRows(),ledger(),budget());
 $("#planTotals").innerHTML=planSummaryMarkup(summary);
 for(const [i,line] of summary.lines.entries()){const el=$("#planResult"+i);if(el)el.innerHTML=planLineMarkup(line);$("#planQty"+i)?.setAttribute("aria-invalid",String(line.quantity===null));$("#planQuote"+i)?.setAttribute("aria-invalid",String(!!line.quoteRaw&&line.quote===null));}
}
function addPlanRow(){
 const key=$("#planProduct")?.value;
 if(!key||planRows().length>=MAX_PLAN_ROWS||planRows().some(r=>r.key===key)||!shoppingCatalog(ledger()).some(c=>c.key===key))return;
 planRows().push({key,quantityRaw:"1",quoteRaw:""});render();$("#planQty"+(planRows().length-1))?.focus();
}
function loadExamplePlan(){
 if(!demo()||planRows().length)return;
 const catalog=shoppingCatalog(ledger()),samples=[["Basmati rice","2","250"],["Amul Taaza Milk 500 ml","2","56"],["Laundry detergent 1 kg","1","145"]];
 for(const [label,quantityRaw,quoteRaw] of samples){const entry=catalog.find(c=>c.label===label);if(entry)planRows().push({key:entry.key,quantityRaw,quoteRaw});}
 render();$("#planQty0")?.focus();toast("Authored fictional shelf quotes loaded. No actual market prices.");
}

function guide(){return `<section class="hero"><div><p class="eyebrow">PRODUCT METHODOLOGY</p><h1>Built on evidence.</h1><p class="subtitle">AI reads the receipt. You review. Arithmetic does the rest.</p></div></section><div class="guide-grid">
 <section class="card guide-card"><span class="number">1</span><h2>Read in your language</h2><p>With your own key, Sarvam Vision can read a one-page JPEG or PNG receipt. Sarvam Saaras can transcribe a short reading of the printed receipt when typing or scanning is difficult. Review the returned text. Sarvam Token Factory can then suggest structured purchase rows and original receipt quotes from text, including mixed Indian scripts.</p><p><a href="https://docs.sarvam.ai/doc-ai/parse/overview" target="_blank" rel="noreferrer">Sarvam Vision docs ↗</a> · <a href="https://docs.sarvam.ai/api/token-factory/chat-completions" target="_blank" rel="noreferrer">Token Factory docs ↗</a> · <a href="https://docs.sarvam.ai/api-reference/speech-to-text/transcribe" target="_blank" rel="noreferrer">Saaras docs ↗</a></p></section>
 <section class="card guide-card"><span class="number">2</span><h2>Review before saving</h2><p>Verify merchant, date, quantities, unit, exact product identities, line amounts, tax, discount and total against original text. All monetary math uses integer paise. Invalid totals block saving; missing evidence requires an explicit manual explanation. Duplicate receipt reference and identical source checks prevent obvious double-counting.</p><p>Matching amounts and quotes are checks, not proof of accuracy. Manually confirmed data can still be wrong.</p></section>
 <section class="card guide-card"><span class="number">3</span><h2>Compare like with like</h2><p>Find the latest dated reviewed line for an exact product identity and unit. If more than one observation shares the latest date, no arbitrary latest comparison is shown. Compare its listed price per unit with the lowest earlier reviewed price. Show the difference on the latest quantity, both source receipts, and the formula. Receipt-wide discounts/tax are not allocated. No live price prediction or guaranteed savings. Download a historical price-check list. In the local Next shop planner, select exact reviewed products, enter planned quantities and shelf line quotes you actually observe, and compare them with lowest recorded reference prices while estimating the remaining session budget. This never records spending.</p><p>Use a budget for the displayed session only. Export rows to CSV (receipt totals repeat on each line; do not sum that column across rows).</p></section>
 <section class="card guide-card"><span class="number">4</span><h2>Understand and control</h2><p>Optional Sarvam Mayura translation explains price comparisons in select Indian languages. Bulbul read-aloud narrates a selected historical comparison in English, Hindi or Punjabi, using only the displayed amounts; product names and raw receipt text stay on your device. The English evidence remains the arithmetic source of truth. Translated text is informational and may be imperfect.</p><p><a href="https://docs.sarvam.ai/api-reference/text/translate-text" target="_blank" rel="noreferrer">Translation docs ↗</a> · <a href="https://docs.sarvam.ai/api-reference/text-to-speech/convert" target="_blank" rel="noreferrer">Bulbul docs ↗</a></p></section>
 <section class="card guide-card"><span class="number">5</span><h2>Private by default</h2><p>Personal and fictional ledgers are separate and are not stored in a database or browser storage. They vanish when you refresh or leave. Export CSV for line items or explicitly download a personal JSON backup (including source text) and restore it on a later visit; neither uses the cloud. Keep that file private. No analytics, ad tracking, bank login or payment integration.</p><p>Live requests send your own key and the selected data through our same-origin endpoint to Sarvam. Remove names, addresses, phone numbers, account/card numbers, payment IDs and other sensitive details; use only non-sensitive item/price information. Sarvam documents <a href="https://docs.sarvam.ai/doc-ai/resources/data-retention" target="_blank" rel="noreferrer">default OCR retention of 45 days ↗</a> and <a href="https://www.sarvam.ai/privacy-policy" target="_blank" rel="noreferrer">privacy/training preferences ↗</a>. Check your provider settings before live use. Public app has no shared key.</p></section>
 <section class="card guide-card"><span class="number">6</span><h2>Demo and live are separate</h2><p>The editable demo uses authored fictional receipts, not provider results or market prices. The separate evidence tour shows documented actual smoke evidence; unavailable raw outputs are not recreated. Manual entry requires no API. Live extraction, OCR, speech transcription, read-aloud and optional translation are explicit opt-in and return provider-generated results for checking. This is a hackathon prototype, not an accounting service, investment advice or receipt authenticity verifier.</p></section></div>
 <section class="card table-card"><div class="section-head"><div><p class="small-label">INTEGRATION VALIDATION · 25 DEC 2026</p><h2>Five real Sarvam product smoke tests</h2><p>Fictional inputs only, no actual shopping data or private payment records.</p></div><span class="pill live">Live verified</span></div><div class="test-grid"><article><h3>Token Factory</h3><strong>3 items</strong><p>Expected item count and exact ₹280 total; zero evidence warnings. 731 total tokens.</p></article><article><h3>Vision Document AI</h3><strong>1 / 1</strong><p>Fictional page processed, zero failed pages. Merchant and five printed amounts matched.</p></article><article><h3>Mayura Translate</h3><strong>10 / 10</strong><p>Configured translation languages individually checked for target script and printed numbers; Hindi and nine additional languages.</p></article><article><h3>Saaras v4</h3><strong>14.5 sec</strong><p>Fictional spoken receipt returned English transcript with milk, 68 rupees and total 280 rupees. Review spoken amounts against the receipt.</p></article><article><h3>Bulbul v4 Flash</h3><strong>19.7 sec</strong><p>One fictional English price comparison returned a valid decoded, non-silent WAV clip. Hindi and Punjabi narration scripts are supported; live speech checks are English only.</p></article></div><p class="chart-note">Narrow smoke checks are not benchmarks, full interface localization, or guarantees of translation fidelity. Currency wording may vary; INR source amounts are authoritative. Public workflow uses separate fictional fixtures.</p></section>
 <section class="callout"><div><h2>Try a receipt, without a key.</h2><p>See the complete review and evidence workflow on a fictional mixed-language example.</p></div><button class="button lime" data-action="add">＋ Open receipt inbox</button></section>`;}
function render(){
 translationGate.invalidate();
 $("#navCount").textContent=String(ledger().length);$("#sideMode").textContent=demo()?"Fictional demo":"Personal session";$("#modeBadge").innerHTML=`<span class="dot"></span> ${demo()?"Fictional demo":"Personal workspace"}`;$("#switchButton").textContent=demo()?"Personal workspace":"Fictional demo";
 for(const nav of document.querySelectorAll(".sidebar nav .nav-link")){const active=nav.dataset.action===state.tab;nav.classList.toggle("active",active);if(active)nav.setAttribute("aria-current","page");else nav.removeAttribute("aria-current");}
 $("#main").innerHTML=state.tab==="overview"?overview():state.tab==="receipts"?receipts():state.tab==="planner"?planner():state.tab==="tour"?evidenceTour(demo(),languages):guide();
}
function changeTab(tab){state.tab=tab;render();$("#main").focus();window.scrollTo({top:0,behavior:"auto"});}
function showSettings(){
 $("#apiKey").value=key;$("#keyError").textContent="";if(!$("#settingsDialog").open)$("#settingsDialog").showModal();$("#apiKey").focus();
}
function sourceEntry({source="",ocr=false,rawSource="",voiceRaw=""}={}){
 stopVoice(true);voiceEpoch++;voiceFile=null;
 state.draft=null; state.ocrSource=ocr;state.ocrRaw=rawSource;state.voiceRaw=voiceRaw; $("#receiptTitle").textContent="Add a receipt";
 $("#receiptBody").innerHTML=`<div class="dialog-content"><p>Paste receipt text, scan a photo, or read the receipt aloud in your language. Nothing affects spending until you verify and save it.</p>
 ${demo()?`<div class="action-tile"><h3>Try a fictional receipt</h3><p class="helper">Uses authored example fields, not an API response. Includes a discount and bilingual item labels.</p><div class="button-row"><button class="button secondary small" data-action="sample">Load fictional example</button><button class="button secondary small" data-action="duplicate-example">Try an existing receipt</button><a class="button secondary small" href="/receipt-fixture.png" download="fictional-receipt.png">↓ Fictional photo</a></div></div>`:""}
 <label for="receiptSource">Receipt text / रसीद</label><textarea id="receiptSource" class="source-text" maxlength="10000" placeholder="Paste printed receipt text here. Redact any personal or payment details first.">${esc(source)}</textarea>
 ${voiceRaw?`<p class="status-text">✓ Sarvam Saaras returned speech text. Correct every number and item against the printed receipt. Convert verified spoken number words into digits in the editable text, or enter fields manually; the raw speech transcript is retained.</p><details class="review-source"><summary>Machine speech transcript</summary><pre>${esc(voiceRaw)}</pre></details>`:""}
 ${ocr?`<p class="status-text">✓ Sarvam Vision returned text. Review this normalized text against your original photo before extracting or entering fields.</p><details class="review-source"><summary>Raw OCR transcript (plain text)</summary><pre>${esc(rawSource)}</pre></details>`:""}
 <div class="action-tile"><h3>Read a photo with Sarvam Vision</h3><p class="helper">One JPEG or PNG photo, up to 1 MiB, one receipt only. Requires your own key and uses credits. The image is sent only after you click Read photo.</p><label for="receiptPhoto">Choose receipt image</label><input id="receiptPhoto" type="file" accept="image/jpeg,image/png"><label for="ocrLanguage">Receipt language</label><select id="ocrLanguage">${langOpts(true)}</select><button class="button secondary small" data-action="ocr">Read photo with Sarvam</button></div>
 <div class="action-tile voice-tile"><div class="voice-head"><div><h3>Read aloud with Sarvam Saaras</h3><p class="helper">Useful when typing or scanning is hard. Speak the shop, date, line items and printed amounts. Up to 30 seconds; don't say payment or personal details.</p></div><span class="pill">VOICE</span></div><label for="voiceLanguage">Spoken language</label><select id="voiceLanguage"><option value="unknown">Detect language</option>${langOpts(true)}</select><div class="button-row"><button class="button secondary small" data-action="record-voice">● Record locally</button><button class="button secondary small hidden" data-action="stop-voice">■ Stop</button></div><label for="receiptAudio">Or choose audio (max 5 MiB)</label><input id="receiptAudio" type="file" accept="audio/*,.wav,.mp3,.m4a,.webm,.ogg"><p id="voiceStatus" class="helper" role="status">Recording stays on this device until you explicitly transcribe it. Your clip is not saved in backups.</p><button class="button secondary small" data-action="transcribe">Transcribe with Sarvam</button></div>
 <label class="check-label"><input id="liveConsent" type="checkbox"> I confirm this selected text, image or speech clip contains no sensitive or identifying information, I may send it to Sarvam under its data policies, and live calls may use my own credits.</label>
 <p id="sourceStatus" class="status-text" role="status"></p><p id="sourceError" class="error-text" role="alert"></p>
 <div class="button-row"><button class="button secondary" data-action="manual">Enter fields manually</button><button class="button primary" data-action="extract">Extract with Sarvam</button><button class="text-button" data-action="settings">${key?"Change key":"Set my key"}</button></div></div>`;
}
function openAdd(){operation++;sourceEntry();if(!$("#receiptDialog").open)$("#receiptDialog").showModal();}
function openReceipt(r){
 state.openDetail=r.id;$("#receiptTitle").textContent="Receipt evidence";
 $("#receiptBody").innerHTML=`<div class="dialog-content"><div class="section-head"><div><h2>${esc(r.merchant)}</h2><p>${esc(dateLabel(r.date))} · ${esc(r.reference||"No reference")}</p></div><span class="pill">${esc(r.sourceMode)}</span></div><div class="detail-meta"><div><small>Printed total</small><strong>${esc(money(r.total))}</strong></div><div><small>Line items</small><strong>${r.items.length}</strong></div><div><small>Human review</small><strong>Confirmed</strong></div></div>
 <div class="review-source"><strong>Original receipt text</strong><pre>${esc(r.source)}</pre></div>${r.ocrRaw?`<details class="review-source"><summary>Raw Sarvam Vision transcript</summary><pre>${esc(r.ocrRaw)}</pre></details><p class="helper">Evidence quotes refer to the normalized OCR transcript, not direct image coordinates.</p>`:""}
 ${r.items.map(it=>`<div class="item-edit"><header><strong>${esc(it.label)}</strong><strong>${esc(money(it.amount))}</strong></header><p class="helper">${esc(it.category)} · ${esc(it.quantity)} ${esc(it.unit)} · ID: ${esc(it.identity)}</p><p class="helper">Copied evidence: <q>${esc(it.evidence||"Manual verification")}</q></p></div>`).join("")}
 <p>Tax ${esc(money(r.tax))} · Discount ${esc(money(r.discount))} · Other fees ${esc(money(r.fees))}</p><div class="reconciliation"><strong>✓ Reconciled in integer paise</strong>Line amounts plus tax and fees, minus discount, match the printed total.</div>
 ${r.voiceRaw?`<details class="review-source"><summary>Raw Sarvam Saaras transcript</summary><pre>${esc(r.voiceRaw)}</pre></details><p class="helper">Speech transcription is not direct receipt evidence; user checked the actual receipt.</p>`:""}${r.priorReviewNote?`<details class="review-source"><summary>Prior reviewer note (earlier backup)</summary><p>${esc(r.priorReviewNote)}</p></details>`:""}${r.reviewNote?`<p><strong>Reviewer note:</strong> ${esc(r.reviewNote)}</p>`:""}${r.provider?`<p class="helper">Extraction: ${esc(r.provider)} · ${esc(r.model??"")} — user confirmed after extraction.</p>`:""}
 <div class="button-row"><button class="button secondary" data-action="close-receipt">Close</button><button class="text-button danger-action" data-action="delete" data-id="${esc(r.id)}">Remove from session</button></div></div>`;
 if(!$("#receiptDialog").open)$("#receiptDialog").showModal();
}
const input=(label,field,value,type="text",extra="")=>`<label for="${field}">${label}</label><input id="${field}" name="${field}" type="${type}" value="${esc(value)}" ${extra}>`;
function review(draft){
 stopVoice(true);voiceEpoch++;voiceFile=null;
 state.draft=structuredClone(draft);state.draft.items=state.draft.items??[];$("#receiptTitle").textContent="Review & reconcile";
 $("#receiptBody").innerHTML=`<form id="reviewForm" class="dialog-content" novalidate><div class="banner"><span class="pill">${esc(draft.sourceMode)}</span><span>Check every field with the original receipt. No automatic saving.</span></div>
 <details class="review-source" open><summary>Original receipt text</summary><pre>${esc(draft.source)}</pre></details>${draft.ocrRaw?`<details class="review-source"><summary>Raw Sarvam Vision transcript (not rendered as HTML)</summary><pre>${esc(draft.ocrRaw)}</pre></details><p class="helper">Evidence quotes refer to the normalized OCR text above. Check the original receipt photo separately.</p>`:""}
 ${draft.voiceRaw?`<details class="review-source"><summary>Raw Sarvam Saaras transcript</summary><pre>${esc(draft.voiceRaw)}</pre></details><p class="helper">Check every spoken transcription against the actual receipt; amounts may be misheard or written as words. Correct the receipt text to numeric amounts before extraction, or enter fields manually and explain any evidence warnings.</p>`:""}
 <div class="fields"><div>${input("Merchant","merchant",draft.merchant,"text",'maxlength="100"')}</div><div>${input("Date","date",draft.date,"date")}</div><div>${input("Receipt reference","reference",draft.reference,"text",'maxlength="100"')}</div></div>
 <h3>Line items</h3><p class="helper">Identity must mean the same exact product/size/variant across receipts. Amount is total for the line (not per unit).</p><div id="items">${draft.items.map((it,i)=>`<section class="item-edit" data-index="${i}"><header><strong>Item ${i+1}</strong><button class="remove" type="button" data-action="remove-item" data-index="${i}">Remove</button></header><div class="field-2"><div>${input("Printed name","label"+i,it.label,"text",'maxlength="120"')}</div><div>${input("Exact comparable identity","identity"+i,it.identity,"text",'maxlength="120"')}</div></div><div class="item-grid"><div>${input("Quantity","quantity"+i,it.quantity,"number",'step="0.001" min="0.001" max="1000"')}</div><div><label for="unit${i}">Unit</label><select id="unit${i}" name="unit${i}">${opts(UNITS,it.unit)}</select></div><div><label for="category${i}">Category</label><select id="category${i}" name="category${i}">${opts(CATEGORIES,it.category)}</select></div><div>${input("Line ₹","amount"+i,amountInput(it.amount),"text",'inputmode="decimal"')}</div></div><div>${input("Exact quote with amount","evidence"+i,it.evidence,"text",'maxlength="500"')}</div></section>`).join("")}</div><button type="button" class="button secondary small" data-action="add-item">＋ Add item</button>
 <h3>Printed amounts</h3><div class="adjustments">${["total","tax","discount","fees"].map(f=>`<div>${input(f==="total"?"Total ₹":f==="fees"?"Other fees ₹":f[0].toUpperCase()+f.slice(1)+" ₹",f,amountInput(draft[f]),"text",'inputmode="decimal"')}</div>`).join("")}</div><div class="field-2">${["total","tax","discount","fees"].map(f=>`<div>${input((f==="fees"?"Fees":f[0].toUpperCase()+f.slice(1))+" evidence",f+"Evidence",draft[f+"Evidence"],"text",'maxlength="500"')}</div>`).join("")}</div>
 <div id="reconciliation" class="reconciliation" role="status"></div><label for="reviewReason">Manual review note (required if evidence checks fail)</label><textarea id="reviewReason" rows="2" maxlength="500" placeholder="Explain the source discrepancy and what you manually checked."></textarea><label class="check-label"><input type="checkbox" id="reviewConfirm"> I checked the merchant, date, identity, units, quantities, source quotes and totals against the original receipt.</label><div id="reviewError" class="error-text" role="alert"></div><div class="button-row"><button type="button" class="button secondary" data-action="back-source">Back to receipt text</button><button type="submit" class="button primary">✓ Save reviewed receipt</button></div></form>`;
 updateReconciliation();
}
function formDraft(){
 const d=structuredClone(state.draft), form=$("#reviewForm"); if(!form)return d;
 const fd=new FormData(form),val=n=>String(fd.get(n)??"").trim();
 for(const f of ["merchant","date","reference","totalEvidence","taxEvidence","discountEvidence","feesEvidence"])d[f]=val(f);
 for(const f of ["total","tax","discount","fees"])d[f]=paise(val(f));
 d.items=d.items.map((it,i)=>({label:val("label"+i),identity:val("identity"+i),quantity:val("quantity"+i)===""?null:Number(val("quantity"+i)),unit:val("unit"+i),category:val("category"+i),amount:paise(val("amount"+i)),evidence:val("evidence"+i)}));
 return d;
}
function updateReconciliation(){
 if(!$("#reconciliation")||!state.draft)return;const d=formDraft(),c=validate(d),dupe=duplicateOf(d,ledger()),el=$("#reconciliation");const ok=c.valid&&!dupe;
 el.classList.toggle("bad",!ok||c.warnings.length>0);
 el.innerHTML=`<strong>${ok?"✓ Amounts reconcile":"Needs review"} · line subtotal ${esc(money(c.subtotal))}</strong>${c.computed!==null?`Calculated total: ${esc(money(c.computed))}`:"Enter all monetary amounts."}${dupe?`<p><strong>Potential duplicate:</strong> Already matches ${esc(dupe.merchant)} (${esc(dupe.reference||dupe.date)}).</p>`:""}${c.errors.length?`<ul>${c.errors.map(e=>`<li>${esc(e)}</li>`).join("")}</ul>`:""}${c.warnings.length?`<ul>${c.warnings.map(e=>`<li>${esc(e)}</li>`).join("")}</ul>`:""}`;
}
async function api(body){
 if(!key)throw Error("Enter your own Sarvam API key in Settings first.");
 const r=await fetch("/api/sarvam",{method:"POST",headers:{"Content-Type":"application/json","x-rupeelens-key":key},body:JSON.stringify(body),cache:"no-store",credentials:"same-origin"});
 let x;try{x=await r.json();}catch{throw Error("Unexpected server response.");}
 if(!r.ok)throw Error(x.error||"API request failed.");return x;
}
function sourceStatus(s,error=false){const e=error?$("#sourceError"):$("#sourceStatus");if(e)e.textContent=s;}
function setBusy(b){for(const a of $("#receiptBody").querySelectorAll('button[data-action="ocr"],button[data-action="extract"],button[data-action="manual"],button[data-action="sample"],button[data-action="duplicate-example"],button[data-action="record-voice"],button[data-action="transcribe"],#receiptAudio,#voiceLanguage,#receiptSource,#receiptPhoto,#ocrLanguage,#liveConsent'))a.disabled=b;}
function requireConsent(){if(!$("#liveConsent")?.checked)throw Error("Please confirm the consent checkbox for this live request.");if(!key){showSettings();throw Error("Set your key, then explicitly retry the live request.");}}
async function extract(){
 const op=++operation;
 try{requireConsent();stopVoice(true);const source=$("#receiptSource").value.trim();if(!source)throw Error("Paste or read the receipt text first.");setBusy(true);sourceStatus("",true);sourceStatus("");sourceStatus("Sarvam is structuring the receipt. Please wait…");const r=await api({action:"extract",source,consent:true});if(op!==operation)return;review({...r.draft,provider:r.provider,model:r.model,ocrRaw:state.ocrRaw||undefined,voiceRaw:state.voiceRaw||undefined,sourceMode:(state.ocrSource?"Sarvam Vision + text extraction":state.voiceRaw?"Sarvam Saaras + text extraction":r.draft.sourceMode)+(demo()?" · demo workspace":"")});toast("Live Sarvam draft received. Please verify the evidence.");}
 catch(e){if(op===operation)sourceStatus(e.message,true);}finally{if(op===operation)setBusy(false);}
}
function voiceStatus(message){const el=$("#voiceStatus");if(el)el.textContent=message;}
function voiceButtons(on){const start=$('[data-action="record-voice"]'),stop=$('[data-action="stop-voice"]');if(start)start.disabled=on;if(stop)stop.classList.toggle("hidden",!on);}
function stopVoice(discard=false){
 const cap=voiceCapture;if(!cap)return;
 cap.discard=discard;clearTimeout(cap.timer);
 if(cap.recorder?.state==="recording")cap.recorder.stop();
 cap.stream?.getTracks().forEach(t=>t.stop());voiceCapture=null;voiceButtons(false);
}
async function recordVoice(){
 if(voiceCapture)return;
 const cap={discard:false,chunks:[],epoch:++voiceEpoch};voiceCapture=cap;voiceButtons(true);
 try{
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error("Recording is unavailable here. Choose an audio file instead.");
  voiceStatus("Allow microphone access to record a short receipt reading.");
  cap.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false});
  if(voiceCapture!==cap||cap.discard){cap.stream.getTracks().forEach(t=>t.stop());return;}
  voiceFile=null;$("#receiptAudio").value="";
  cap.recorder=new MediaRecorder(cap.stream);
  cap.recorder.ondataavailable=e=>{if(e.data.size)cap.chunks.push(e.data);};
  cap.recorder.onerror=()=>{stopVoice(true);voiceStatus("Recording failed. Choose an audio file instead.");};
  cap.recorder.onstop=()=>{
   if(cap.discard||cap.epoch!==voiceEpoch||!$("#receiptAudio")||!$("#receiptDialog").open||voiceCapture)return;
   voiceFile=new Blob(cap.chunks,{type:cap.recorder.mimeType||"audio/webm"});
   voiceStatus("Recording ready. Confirm consent, then transcribe. Nothing sent yet.");
  };
  cap.recorder.start();voiceStatus("Recording… Read the receipt, then Stop. Auto-stops after 25 seconds.");
  cap.timer=setTimeout(()=>{if(voiceCapture===cap)stopVoice();},25000);
 }catch(e){if(voiceCapture===cap){stopVoice(true);voiceStatus("Couldn't access the mic. Choose an audio file instead.");}}
}
async function transcribe(){
 const op=++operation;
 try{
  requireConsent();
  if(voiceCapture)throw Error("Stop your recording first.");
  const file=voiceFile??$("#receiptAudio").files[0];if(!file)throw Error("Record or select a short clip first.");
  if($("#receiptSource").value.trim()&&!window.confirm("Replace the receipt text with the speech transcript?"))return;
  const language=$("#voiceLanguage").value;setBusy(true);sourceStatus("",true);voiceStatus("Preparing clip on your device…");
  const wav=await localWav(file);if(op!==operation)return;
  voiceStatus("Transcribing your short clip…");
  const result=await api({action:"transcribe",audio:wav.audio,language,consent:true});if(op!==operation)return;
  sourceEntry({source:result.source,voiceRaw:result.source});$("#receiptSource").focus();
  toast("Speech transcript received. Verify the numbers and words before extracting fields.");
 }catch(e){if(op===operation){voiceStatus("No receipt saved. You can retry or enter text manually.");sourceStatus(e.message,true);}}
 finally{if(op===operation)setBusy(false);}
}
function delay(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
async function ocr(){
 const op=++operation;
 try{requireConsent();stopVoice(true);const file=$("#receiptPhoto").files[0],lang=$("#ocrLanguage").value;if(!file||!["image/jpeg","image/png"].includes(file.type)||file.size>1048576)throw Error("Select one JPEG or PNG photo, no larger than 1 MiB.");setBusy(true);sourceStatus("",true);sourceStatus("");sourceStatus("Submitting one receipt photo to Sarvam Vision…");const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(file);});
 const job=await api({action:"ocr-start",mime:file.type,image,language:lang,consent:true});
 for(let i=0;i<12;i++){
  if(op!==operation)return;sourceStatus(`Reading document · check ${i+1} of 12. It may take a moment.`);await delay(3500);if(op!==operation)return;
  const s=await api({action:"ocr-status",jobId:job.jobId,consent:true});if(op!==operation)return;
  if(s.status==="completed"){sourceEntry({source:s.source,ocr:true,rawSource:s.rawSource});toast("Live Sarvam Vision text received. Review before extracting fields.");return;}
 }
 throw Error("The job did not complete in the bounded polling window. No additional job was submitted. Use manual receipt text; check your Sarvam dashboard for job status.");
 }catch(e){if(op===operation)sourceStatus(e.message,true);}finally{if(op===operation)setBusy(false);}
}
function currentTranslation(){
 if(state.tab!=="overview")return null;
 return translationSelection(state.mode,$("#language")?.value,opportunities(ledger()));
}
function resetTranslationUI(){
 translationGate.invalidate();
 const select=$("#language"),checkbox=$("#translationConsent"),preview=$("#translationPreview"),target=$("#translationTarget"),button=$('[data-action="translation"]'),translated=$("#translated"),status=$("#translationStatus");
 if(!select||!checkbox)return;
 checkbox.checked=false;checkbox.disabled=false;
 if(preview)preview.textContent=currentTranslation()?.input??"";
 if(target)target.textContent=languages[select.value]??"";
 if(button){button.disabled=false;button.textContent="Translate with Sarvam";}
 if(translated){translated.className="hidden";translated.replaceChildren();translated.removeAttribute("lang");}
 if(status)status.textContent="";
}
function updateTranslationConsent(){
 if($("#translationConsent")?.checked)translationGate.bind(currentTranslation());else translationGate.revoke();
}
async function translate(button){
 const selected=currentTranslation(),checkbox=$("#translationConsent"),status=$("#translationStatus");
 if(!selected||!checkbox?.checked){toast("Confirm the exact text and target language first.");return;}
 if(!key){showSettings();toast("Set your own key, then review and consent again.");return;}
 const request=translationGate.begin(selected);
 if(!request){resetTranslationUI();toast("The selected text or language changed. Please review and confirm again.");return;}
 // Consent is consumed before dispatch. Language selection remains usable:
 // switching invalidates this result, and no new provider request is automatic.
 checkbox.checked=false;checkbox.disabled=true;button.disabled=true;button.textContent="Translating…";status.textContent="Translating the selected comparison…";
 const previous=$("#translated");previous.className="hidden";previous.replaceChildren();
 try{
  const r=await api({action:"translate",input:request.selection.input,language:request.selection.language,consent:true});
  if(!translationGate.current(request,currentTranslation())||!button.isConnected)return;
  if(typeof r.translated!=="string"||!r.translated.trim()||r.translated.length>4000)throw Error("Unexpected translation response.");
  const e=$("#translated"),heading=document.createElement("strong"),body=document.createElement("p"),caution=document.createElement("p");
  heading.textContent="Live translation · "+languages[request.selection.language];
  body.lang=request.selection.language;body.textContent=r.translated;
  caution.textContent="Refer to original English amounts; translation may be imperfect.";caution.className="helper";
  e.replaceChildren(heading,body,caution);e.className="translated";status.textContent="";
 }catch(e){if(translationGate.current(request,currentTranslation())&&button.isConnected){status.textContent="No translation displayed.";toast(e.message);}}
 finally{if(translationGate.current(request,currentTranslation())&&button.isConnected){checkbox.disabled=false;button.disabled=false;button.textContent="Translate with Sarvam";}}
}
function clearNarrationAudio(){
 const audio=$("#narrationAudio");if(audio){audio.pause();audio.removeAttribute("src");audio.load();}
 if(narrationUrl){URL.revokeObjectURL(narrationUrl);narrationUrl=null;}
 $("#narrationPlayer")?.classList.add("hidden");
}
function closeNarration(){narrationEpoch++;clearNarrationAudio();narrationSelection=null;$("#narrationDialog").close();}
function setNarrationBusy(b){for(const selector of ["#narrationLanguage","#narrationConsent",'[data-action="narrate"]','#narrationDialog [data-action="settings"]'])$(selector).disabled=b;}
function updateNarration(){
 narrationEpoch++;clearNarrationAudio();$("#narrationConsent").checked=false;$("#narrationError").textContent="";$("#narrationStatus").textContent="";setNarrationBusy(false);
 if(!narrationSelection)return;
 const language=$("#narrationLanguage").value;
 $("#narrationPreview").textContent=comparisonSpeech({...narrationSelection,language});
 $("#narrationPreview").lang=language;
}
function openNarration(index){
 const o=opportunities(ledger()).slice(0,5)[index];if(!o)return;
 narrationSelection={latestUnit:o.latestUnit,earlierUnit:o.earlierUnit,difference:o.difference};
 $("#narrationItem").textContent=o.label;
 $("#narrationAmounts").textContent=money(o.latestUnit)+" / "+o.unit+" now · "+money(o.earlierUnit)+" earlier · "+money(o.difference)+" historical difference";
 $("#narrationLanguage").innerHTML=Object.entries(NARRATION_LANGUAGES).map(([code,name])=>`<option value="${esc(code)}">${esc(name)}</option>`).join("");
 updateNarration();$("#narrationDialog").showModal();$("#narrationLanguage").focus();
}
async function narrate(){
 const dialog=$("#narrationDialog"),op=++narrationEpoch;
 if(!dialog.open||!narrationSelection)return;
 $("#narrationError").textContent="";
 if(!$("#narrationConsent").checked){$("#narrationError").textContent="Confirm this request may send the displayed comparison to Sarvam.";$("#narrationConsent").focus();return;}
 if(!key){showSettings();$("#narrationError").textContent="Set your own key, then explicitly click Generate audio again.";return;}
 const language=$("#narrationLanguage").value,selected={...narrationSelection,language};
 clearNarrationAudio();setNarrationBusy(true);$("#narrationConsent").checked=false;$("#narrationStatus").textContent="Generating the spoken comparison…";
 try{
  comparisonSpeech(selected);
  const r=await api({action:"narrate",...selected,consent:true});
  if(op!==narrationEpoch||!dialog.open)return;
  if(typeof r.audio!=="string"||r.audio.length>1800000||r.language!==language||r.model!=="bulbul:v4-flash")throw Error("Unexpected narration response.");
  const bytes=Uint8Array.from(atob(r.audio),c=>c.charCodeAt(0));
  narrationUrl=URL.createObjectURL(new Blob([bytes],{type:"audio/wav"}));
  const audio=$("#narrationAudio");audio.src=narrationUrl;audio.lang=language;
  $("#narrationPlayer").classList.remove("hidden");$("#narrationStatus").textContent="Audio ready. Press play to hear this comparison.";
  audio.focus();
 }catch(e){if(op===narrationEpoch&&dialog.open){clearNarrationAudio();$("#narrationStatus").textContent="";$("#narrationError").textContent=e.message;}}
 finally{if(op===narrationEpoch&&dialog.open)setNarrationBusy(false);}
}
function downloadText(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function downloadChecklist(){const list=opportunities(ledger());if(!list.length){toast("No comparable prior prices yet.");return;}const lines=["RupeeLens · Next-shop price checklist",demo()?"FICTIONAL DEMO — NOT ACTUAL PRICES":"Review at next shopping trip", "", "These are historical comparisons, not offers or predictions. Verify current price, product size, unit, tax and discounts before buying.",""];
 for(const o of list){lines.push("[ ] "+o.label+" ("+o.unit+")","Latest: "+o.latest.receipt.merchant+" · "+o.latest.receipt.date+" · "+o.latest.item.quantity+" "+o.unit+" for "+money(o.latest.item.amount),"Earlier check: "+o.earlier.receipt.merchant+" · "+o.earlier.receipt.date+" · "+o.earlier.item.quantity+" "+o.unit+" for "+money(o.earlier.item.amount),"Difference on latest quantity: "+money(o.difference)+" (not realized savings)","");}
 downloadText("rupeelens-"+state.mode+"-price-checklist.txt",lines.join("\n"),"text/plain;charset=utf-8");toast("Historical price-check list downloaded.");}
function openBackup(){
 if(demo()){toast("Switch to personal workspace to back up or restore receipts.");return;}
 backupEpoch++;state.pendingBackup=null;$("#receiptTitle").textContent="Local backup & restore";
 $("#receiptBody").innerHTML=`<div class="dialog-content"><p>Carry your personal ledger to the next shopping trip without an account or cloud storage. A JSON backup includes receipt labels, dates, amounts and original receipt text. <strong>Keep this file private.</strong> It never includes your Sarvam key.</p><section class="action-tile"><h3>Save a local copy</h3><p class="helper">${ledger().length} reviewed personal receipts; current session budget ${esc(money(budget()))}. Restore this file later in Personal mode.</p><button class="button secondary" data-action="backup-download">↓ Download JSON backup</button></section><section class="action-tile"><h3>Restore a previous backup</h3><p class="helper">Maximum 100 reviewed receipts, 2 MiB. Receipt data is revalidated locally. Earlier backups may need a one-time source review for newly flagged evidence. Restoring replaces this personal ledger and its draft shopping plan; it does not merge or upload data.</p><label for="backupFile">Choose RupeeLens JSON backup</label><input id="backupFile" type="file" accept=".json,application/json"><p id="backupStatus" class="status-text" role="status"></p><div id="backupPreview"></div><label class="check-label"><input type="checkbox" id="backupConfirm"> This file is my previously reviewed personal backup. I verified its receipts and understand restore replaces the current personal ledger.</label><p id="backupError" class="error-text" role="alert"></p><button class="button primary" data-action="backup-restore">Restore personal ledger</button></section></div>`;
 if(!$("#receiptDialog").open)$("#receiptDialog").showModal();
}
function legacyReviewMarkup(r,entry){
 const i=entry.index;
 return `<details class="review-source legacy-review" open><summary>Review receipt ${i+1}: ${esc(r.merchant)} · ${esc(r.date)} · ${esc(money(r.total))}</summary><p class="helper">Newly flagged by stronger evidence checks. Nothing will be restored until you verify every flagged receipt yourself.</p><ul class="legacy-warnings">${entry.warnings.map(w=>`<li>${esc(w)}</li>`).join("")}</ul>${entry.allWarnings.length>entry.warnings.length?`<details><summary>All current evidence warnings</summary><ul>${entry.allWarnings.map(w=>`<li>${esc(w)}</li>`).join("")}</ul></details>`:""}<h3>Original saved receipt text</h3><pre>${esc(r.source)}</pre>${r.ocrRaw?`<details><summary>Raw OCR transcript</summary><pre>${esc(r.ocrRaw)}</pre></details>`:""}${r.voiceRaw?`<details><summary>Raw speech transcript</summary><pre>${esc(r.voiceRaw)}</pre></details>`:""}<p class="helper">Compare the saved records below against your original receipt; do not confirm if you cannot verify the source.</p>${r.items.map((it,n)=>`<div class="legacy-line"><strong>${n+1}. ${esc(it.label)} · ${esc(money(it.amount))}</strong><p>Identity: ${esc(it.identity)} · ${esc(it.quantity)} ${esc(it.unit)} · ${esc(it.category)}</p><q>${esc(it.evidence||"No quoted evidence")}</q></div>`).join("")}<div class="legacy-line">${["total","tax","discount","fees"].map(f=>`<p><strong>${esc(f)}: ${esc(money(r[f]))}</strong>${r[f+"Evidence"]?` · ${esc(r[f+"Evidence"])}`:""}</p>`).join("")}</div>${r.reviewNote?`<p><strong>Previous reviewer note (preserved):</strong> ${esc(r.reviewNote)}</p>`:""}<label for="legacyNote${i}">Explain how you verified each warning against your original receipt</label><textarea id="legacyNote${i}" aria-label="Explain new evidence warnings for receipt ${i+1}: ${esc(r.merchant)}" rows="3" maxlength="500" placeholder="Explain the disputed amount or repeated quote and what confirms it."></textarea><p class="helper">At least 16 characters and 3 distinct words. The new note is retained with the receipt; your previous note is preserved.</p><label class="check-label"><input type="checkbox" id="legacyConfirm${i}" aria-label="Confirm original source review of receipt ${i+1}: ${esc(r.merchant)}"> I checked this receipt's original source and each listed warning and confirm all saved fields, line amounts and adjustments are correct.</label></details>`;
}
async function previewBackup(file){
 const op=++backupEpoch;state.pendingBackup=null;$("#backupError").textContent="";$("#backupStatus").textContent="";$("#backupPreview").innerHTML="";$("#backupConfirm").checked=false;
 if(!file)return;
 try{
  if(file.size>2097152)throw Error("Backup exceeds 2 MiB.");
  const raw=await file.text();if(op!==backupEpoch||!$("#backupPreview")||$("#backupFile")?.files[0]!==file)return;
  const p=inspectBackup(raw);state.pendingBackup={raw,file,reviewRequired:p.reviewRequired};
  const total=p.rows.reduce((a,r)=>a+r.total,0),reviews=new Map(p.reviewRequired.map(r=>[r.index,r]));
  $("#backupStatus").textContent=`Structure and reconciliation passed: ${p.rows.length} receipts, ${money(total)} total, ${money(p.budget)} budget. ${reviews.size?reviews.size+" earlier receipt(s) need new manual source verification before restore.":"Verify the receipts below."}`;
  $("#backupPreview").innerHTML=`<div class="review-source backup-review"><strong>Backup receipt preview</strong>${reviews.size?`<p class="helper">Your existing ledger and original backup are unchanged. If any flagged receipt cannot be verified, cancel restore and keep the original file. Do not guess or waive an evidence warning.</p>`:""}${p.rows.length?p.rows.map((r,i)=>reviews.has(i)?legacyReviewMarkup(r,reviews.get(i)):`<details><summary>${esc(r.merchant)} · ${esc(r.date)} · ${esc(money(r.total))}</summary><pre>${esc(r.source)}</pre><p class="helper">${r.items.length} items · ${esc(r.sourceMode)}</p></details>`).join(""):"<p>Empty ledger</p>"}</div>`;
 }catch(e){if(op===backupEpoch&&$("#backupError")&&$("#backupFile")?.files[0]===file)$("#backupError").textContent=e.message;}
}
function backupReviews(){
 return state.pendingBackup.reviewRequired.map(r=>({index:r.index,confirmed:$("#legacyConfirm"+r.index)?.checked===true,note:$("#legacyNote"+r.index)?.value??""}));
}
function exportCsv(){if(!ledger().length){toast("No reviewed receipts to export.");return;}const url=URL.createObjectURL(new Blob(["\ufeff"+csv(ledger())],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="rupeelens-"+state.mode+"-receipts.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("CSV exported. Receipt totals repeat once per line item.");}
document.addEventListener("click",async e=>{
 const btn=e.target.closest("[data-action]");if(!btn)return;e.preventDefault();const action=btn.dataset.action;
 if(["overview","receipts","guide","planner","tour"].includes(action)){changeTab(action);return;}
 switch(action){
 case "add":openAdd();break;
 case "switch-mode":state.mode=demo()?"personal":"demo";render();toast(demo()?"Fictional workspace restored.":ledger().length?"Personal workspace restored for this session.":"Personal workspace is empty and session-only.");break;
 case "settings":showSettings();break;
 case "close-settings":$("#settingsDialog").close();$("#apiKey").value="";break;
 case "forget-key":key="";resetTranslationUI();$("#apiKey").value="";$("#keyError").textContent="";$("#settingsDialog").close();toast("API key forgotten.");break;
 case "save-key":{const v=$("#apiKey").value.trim();if(!/^[A-Za-z0-9_.-]{15,200}$/.test(v)){$("#keyError").textContent="Enter a valid-looking Sarvam API key.";break;}key=v;resetTranslationUI();$("#apiKey").value="";$("#settingsDialog").close();toast("Your key is held in memory for this session only. It hasn't been tested.");break;}
 case "close-receipt":$("#receiptDialog").close();break;
 case "sample":review(structuredClone(SAMPLE_DRAFT));break;
 case "duplicate-example":review(structuredClone(SAMPLE_DUPLICATE));break;
 case "manual":{const source=$("#receiptSource").value.trim();if(!source){sourceStatus("Paste or read the receipt text first.",true);break;}review({...blank(source,(state.ocrSource?"Sarvam Vision + manual review":state.voiceRaw?"Sarvam Saaras + manual review":"Manual text")+(demo()?" · demo workspace":"")),ocrRaw:state.ocrRaw||undefined,voiceRaw:state.voiceRaw||undefined});break;}
 case "extract":await extract();break;
 case "record-voice":await recordVoice();break;
 case "stop-voice":stopVoice();break;
 case "transcribe":await transcribe();break;
 case "ocr":await ocr();break;
 case "back-source":sourceEntry({source:state.draft.source,ocr:Boolean(state.draft.ocrRaw),rawSource:state.draft.ocrRaw??"",voiceRaw:state.draft.voiceRaw??""});break;
 case "add-item":{const d=formDraft();if(d.items.length>=40){toast("Maximum 40 line items.");break;}d.items.push({label:"",identity:"",quantity:1,unit:"item",category:"Other",amount:null,evidence:""});review(d);break;}
 case "remove-item":{const d=formDraft();if(d.items.length===1){toast("At least one line item is needed.");break;}d.items.splice(Number(btn.dataset.index),1);review(d);break;}
 case "budget-save":{const p=paise($("#budget").value);if(p===null){toast("Enter a valid nonnegative budget amount.");break;}state.budgets[state.mode]=p;render();toast("Session budget updated.");break;}
 case "detail":{const r=ledger().find(x=>x.id===btn.dataset.id);if(r)openReceipt(r);break;}
 case "delete":{const r=ledger().find(x=>x.id===btn.dataset.id);if(r&&window.confirm("Remove this reviewed receipt from the session?")){state.ledgers[state.mode]=ledger().filter(x=>x.id!==r.id);$("#receiptDialog").close();render();toast("Receipt removed; dashboard recalculated.");}break;}
 case "export":exportCsv();break;
 case "checklist":downloadChecklist();break;
 case "backup":openBackup();break;
 case "backup-download":{try{if(demo())throw Error("Personal mode only.");downloadText("rupeelens-personal-backup.json",encodeBackup(ledger(),budget()),"application/json");toast("Private backup downloaded. Keep it secure.");}catch(e){toast(e.message);}break;}
 case "backup-restore":{try{if(demo()||!state.pendingBackup||$("#backupFile")?.files[0]!==state.pendingBackup.file)throw Error("Select a valid personal backup first.");const restored=restoreBackup(state.pendingBackup.raw,{confirmed:$("#backupConfirm").checked,legacyReviews:backupReviews()});if(ledger().length&&!window.confirm("Replace the "+ledger().length+" currently reviewed personal receipts? This will not merge the ledgers."))break;state.ledgers.personal=restored.ledger;state.plans.personal=[];state.budgets.personal=restored.budget;state.pendingBackup=null;$("#receiptDialog").close();render();toast("Personal ledger restored from private local backup.");}catch(e){$("#backupError").textContent=e.message;}break;}
 case "translation":await translate(btn);break;
 case "tour-practice":if(!demo()){toast("Switch to fictional demo to practice without affecting personal data.");break;}openAdd();review(structuredClone(SAMPLE_DRAFT));break;
 case "plan-add":addPlanRow();break;
 case "plan-example":loadExamplePlan();break;
 case "plan-remove":{const i=Number(btn.dataset.index);if(Number.isInteger(i)&&i>=0&&i<planRows().length){planRows().splice(i,1);render();$("#planProduct")?.focus();}break;}
 case "plan-export":{try{downloadText("rupeelens-"+state.mode+"-next-shop.txt",shoppingPlanText(planRows(),ledger(),budget(),demo()),"text/plain;charset=utf-8");toast("Shopping plan downloaded. Quotes are not saved as spending.");}catch(e){toast(e.message);}break;}
 case "plan-clear":if(planRows().length&&window.confirm("Clear this session's shopping plan? Reviewed receipts stay unchanged.")){planRows().length=0;render();$("#planProduct")?.focus();}break;
 case "listen":openNarration(Number(btn.dataset.index));break;
 case "narrate":await narrate();break;
 case "close-narration":closeNarration();break;
 }
});
document.addEventListener("input",e=>{if(e.target.hasAttribute("data-plan-field")){const row=planRows()[Number(e.target.dataset.index)];const field=e.target.dataset.planField;if(row&&["quantityRaw","quoteRaw"].includes(field)){row[field]=e.target.value;updatePlan();}return;}if(e.target.closest("#reviewForm")&&e.target.name){$("#reviewError").textContent="";updateReconciliation();}});
document.addEventListener("change",e=>{if(e.target.id==="language"){resetTranslationUI();return;}if(e.target.id==="translationConsent"){updateTranslationConsent();return;}if(e.target.id==="narrationLanguage"){updateNarration();return;}if(e.target.id==="receiptAudio"){stopVoice(true);voiceEpoch++;voiceFile=e.target.files[0]??null;voiceStatus(voiceFile?"Selected "+voiceFile.name+". Transcribe only after consent.":"No audio selected.");return;}if(e.target.id==="backupFile"){void previewBackup(e.target.files[0]);return;}if(e.target.closest("#reviewForm")&&e.target.name)updateReconciliation();});
document.addEventListener("submit",e=>{
 if(e.target.id!=="reviewForm")return;e.preventDefault();
 try{const d=formDraft();const r=evidenceSave(d,ledger(),{confirmed:$("#reviewConfirm").checked,reason:$("#reviewReason").value});ledger().push(r);$("#receiptDialog").close();render();toast("Reviewed receipt saved. Spending updated.");}
 catch(err){$("#reviewError").textContent=err.message;}
});
$("#receiptDialog").addEventListener("close",()=>{operation++;stopVoice(true);voiceEpoch++;voiceFile=null;state.draft=null;state.openDetail=null;backupEpoch++;state.pendingBackup=null;});
$("#narrationDialog").addEventListener("cancel",e=>{e.preventDefault();closeNarration();});
$("#narrationAudio").addEventListener("error",()=>{if(narrationUrl&&$("#narrationDialog").open){clearNarrationAudio();$("#narrationStatus").textContent="";$("#narrationError").textContent="This audio could not be played in your browser. The written comparison is still available.";}});
$("#narrationDialog").addEventListener("close",()=>{if($("#narrationDialog").open)return;narrationEpoch++;clearNarrationAudio();narrationSelection=null;$("#narrationConsent").checked=false;});
window.addEventListener("pagehide",()=>{narrationEpoch++;clearNarrationAudio();translationGate.invalidate();});
$("#settingsDialog").addEventListener("close",()=>{$("#apiKey").value="";});
render();
