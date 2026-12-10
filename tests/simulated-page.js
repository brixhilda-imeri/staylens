const {JSDOM}=require('jsdom');const fs=require('fs');const d=require("path").join(__dirname,"..","extension");
const PP='This property is part of our Preferred Partner Program. It’s committed to providing excellent service and good value. It’ll pay us a higher commission if you make a booking.';
const PPL='This property is part of our Preferred Plus Program. It’s committed to providing outstanding service and excellent value. It’ll pay us a higher commission if you make a booking.';
const card=(t,b)=>`<div data-testid="property-card"><div data-testid="title">${t}Opens in new window</div>${b}</div>`;
const html=`<!DOCTYPE html><head><style>.strk{text-decoration:line-through}</style></head><body>
${card('Property A',`<span>Featured</span><button aria-label="${PP}"><svg></svg></button><div>We have 6 left at this price</div>`)}
${card('Property B',`<button aria-label="${PP}"></button><span class="strk">ALL 129,108</span><span>ALL 109,742</span><div>Breakfast included</div>`)}
${card('Property C',`<button aria-label="${PPL}"></button><div>We have 1 left at this price</div>`)}
${card('Property D',`<span>ALL 25,051</span><button aria-label="Save to wishlist"></button>`)}</body>`;
const dom=new JSDOM(html,{url:'https://www.booking.com/searchresults.html?ss=Durr%C3%ABs',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;
w.eval(fs.readFileSync(d+'/patterns.js','utf8'));w.eval(fs.readFileSync(d+'/content.js','utf8'));
console.log(w.__staylens.counts());w.__staylens.findings.forEach(f=>console.log(f.rank,f.listing,'|',f.category,'|',f.text));
