/* כפתור עזרה אופציונלי ליד שאלות שורש/בניין: מציג את הפועל בצורות
   "הוא אתמול / הוא עכשיו / הוא מחר" כדי שהתלמיד יזהה שורש ובניין לבד.
   הנתונים: window.VERB_HINTS = { "<data-id>": [[מילה, עבר, הווה, עתיד, הערה?], ...] } */
(function(){
  var H = window.VERB_HINTS; if (!H) return;
  var css = ".vh-btn{float:left;margin:0 8px 4px 0;font:inherit;font-size:.82em;padding:3px 10px;border-radius:999px;border:1px solid #c9b46a;background:#fff8dc;color:#6b5200;cursor:pointer;white-space:nowrap}"+
    ".vh-btn:hover{background:#fdeeb0}.vh-btn[aria-expanded=true]{background:#f6e08f}"+
    ".vh-box{clear:both;margin:6px 0 8px;padding:8px 10px;border:1px dashed #c9b46a;border-radius:10px;background:#fffcf0}"+
    ".vh-box[hidden]{display:none}.vh-w{font-weight:700;margin-bottom:4px}"+
    ".vh-row{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px}"+
    ".vh-c{background:#fff;border:1px solid #eadcae;border-radius:8px;padding:4px 6px;text-align:center}"+
    ".vh-c small{display:block;color:#8a7a45;font-size:.78em}.vh-c b{font-size:1.15em}"+
    ".vh-note{font-size:.85em;color:#6b5a20;margin:-2px 0 6px}.vh-tip{font-size:.82em;color:#6b5a20}"+
    "@media print{.vh-btn,.vh-box{display:none!important}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var L = ["הוא אתמול","הוא עכשיו","הוא מחר"];
  Object.keys(H).forEach(function(id){
    var fd = document.querySelector('.fd[data-id="'+id+'"]'); if (!fd) return;
    var fl = fd.querySelector(".fl"); if (!fl) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "vh-btn";
    b.textContent = "💡 אתמול / עכשיו / מחר"; b.title = "רמז: הפועל בצורות הוא אתמול / הוא עכשיו / הוא מחר";
    b.setAttribute("aria-expanded","false");
    var box = document.createElement("div"); box.className = "vh-box"; box.hidden = true;
    H[id].forEach(function(r){
      var w = document.createElement("div"); w.className = "vh-w"; w.textContent = r[0]; box.appendChild(w);
      if (r[4]) { var n = document.createElement("div"); n.className = "vh-note"; n.textContent = r[4]; box.appendChild(n); }
      var row = document.createElement("div"); row.className = "vh-row";
      for (var i=0;i<3;i++){ var c=document.createElement("div"); c.className="vh-c";
        c.innerHTML = "<small>"+L[i]+"</small><b></b>"; c.querySelector("b").textContent = r[i+1]; row.appendChild(c); }
      box.appendChild(row);
    });
    var tip = document.createElement("div"); tip.className = "vh-tip";
    tip.textContent = "עכשיו בדקו לפי הכללים שלמדנו: אילו אותיות שורש נשארות בכל הצורות, ומה הסימנים של הבניין?";
    box.appendChild(tip);
    b.onclick = function(){ box.hidden = !box.hidden; b.setAttribute("aria-expanded", String(!box.hidden)); };
    fl.insertBefore(b, fl.firstChild);
    fl.parentNode.insertBefore(box, fl.nextSibling);
  });
})();
