/* Homigo Care — Pure Offline Animated SVG Charts & Mini Calendar */

window.HC_CHARTS = (() => {
  function el(tag, attrs = {}, text = "") {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  }

  function renderRevenueChart(container, trend) {
    container.innerHTML = "";
    if (!trend || trend.length === 0) {
      const empty = el("div", { style: "height:210px;display:flex;align-items:center;justify-content:center;color:var(--hc-ink-soft);font-size:13px;" }, "No revenue points recorded yet.");
      container.appendChild(empty);
      return;
    }

    const wrap = el("div", { style: "position:relative;width:100%;height:220px;" });
    const w = 540, h = 210, pl = 46, pr = 16, pt = 18, pb = 30;
    const cw = w - pl - pr, ch = h - pt - pb;
    const maxV = Math.max(1000, ...trend.map((d) => Math.max(Number(d.net || 0), Number(d.moving_avg || 0)))) * 1.15;

    const svg = svgEl("svg", { viewBox: `0 0 ${w} ${h}`, style: "width:100%;height:100%;overflow:visible;" });
    const defs = svgEl("defs");
    const grad = svgEl("linearGradient", { id: "hcAreaGrad", x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#22B3BE", "stop-opacity": "0.28" }));
    grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#22B3BE", "stop-opacity": "0.01" }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    // Grid lines
    for (let i = 0; i <= 4; i++) {
      const y = pt + (ch / 4) * i;
      svg.appendChild(svgEl("line", { x1: pl, y1: y, x2: w - pr, y2: y, stroke: "#E6F1F3", "stroke-width": "1" }));
      const valLabel = Math.round(maxV * (1 - i / 4));
      const lbl = svgEl("text", { x: pl - 8, y: y + 4, "text-anchor": "end", fill: "#4A6670", "font-size": "11", "font-family": "JetBrains Mono, monospace" });
      lbl.textContent = valLabel >= 1000 ? `${Math.round(valLabel / 1000)}k` : String(valLabel);
      svg.appendChild(lbl);
    }

    const pts = trend.map((d, i) => {
      const x = trend.length === 1 ? pl + cw / 2 : pl + (cw / (trend.length - 1)) * i;
      const yNet = pt + ch - (Number(d.net || 0) / maxV) * ch;
      const yMa = pt + ch - (Number(d.moving_avg || d.net || 0) / maxV) * ch;
      return { x, yNet, yMa, raw: d };
    });

    if (pts.length > 1) {
      const areaD = `M ${pts[0].x} ${pt + ch} ` + pts.map((p) => `L ${p.x} ${p.yNet}`).join(" ") + ` L ${pts[pts.length - 1].x} ${pt + ch} Z`;
      const areaPath = svgEl("path", { d: areaD, fill: "url(#hcAreaGrad)" });
      svg.appendChild(areaPath);

      const lineD = pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.yNet}`).join(" ");
      const linePath = svgEl("path", { d: lineD, fill: "none", stroke: "#09677E", "stroke-width": "2.75", "stroke-linecap": "round", "stroke-linejoin": "round" });
      const totalLen = 1200;
      linePath.style.strokeDasharray = String(totalLen);
      linePath.style.strokeDashoffset = String(totalLen);
      linePath.style.transition = "stroke-dashoffset 850ms cubic-bezier(0.22,1,0.36,1)";
      requestAnimationFrame(() => { linePath.style.strokeDashoffset = "0"; });
      svg.appendChild(linePath);

      const maD = pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.yMa}`).join(" ");
      svg.appendChild(svgEl("path", { d: maD, fill: "none", stroke: "#FD7C41", "stroke-width": "2", "stroke-dasharray": "5 4" }));
    }

    const crosshair = svgEl("line", { x1: 0, y1: pt, x2: 0, y2: pt + ch, stroke: "#22B3BE", "stroke-width": "1.2", "stroke-dasharray": "3 3", opacity: "0" });
    svg.appendChild(crosshair);

    const tooltip = el("div", {
      style: "position:absolute;pointer-events:none;display:none;background:#06333F;color:#fff;padding:7px 10px;border-radius:10px;font-size:12px;box-shadow:0 8px 20px rgba(6,51,63,0.24);z-index:5;white-space:nowrap;"
    });

    pts.forEach((p, idx) => {
      if (idx === 0 || idx === pts.length - 1 || idx % 2 === 0) {
        const xl = svgEl("text", { x: p.x, y: h - 6, "text-anchor": "middle", fill: "#4A6670", "font-size": "11" });
        xl.textContent = String(p.raw.date || "").slice(0, 10);
        svg.appendChild(xl);
      }
      const dot = svgEl("circle", { cx: p.x, cy: p.yNet, r: pts.length === 1 ? "6" : "4.2", fill: "#22B3BE", stroke: "#FFFFFF", "stroke-width": "2", style: "cursor:pointer;" });
      const hit = svgEl("circle", { cx: p.x, cy: p.yNet, r: "16", fill: "transparent", style: "cursor:pointer;" });
      hit.addEventListener("mouseenter", () => {
        crosshair.setAttribute("x1", String(p.x));
        crosshair.setAttribute("x2", String(p.x));
        crosshair.setAttribute("opacity", "1");
        tooltip.textContent = `${p.raw.date}: Rs. ${Math.round(Number(p.raw.net || 0)).toLocaleString()} (${p.raw.orders || 0} orders)`;
        tooltip.style.display = "block";
        tooltip.style.left = `${Math.min(72, Math.max(8, (p.x / w) * 100))}%`;
        tooltip.style.top = "8px";
      });
      hit.addEventListener("mouseleave", () => {
        crosshair.setAttribute("opacity", "0");
        tooltip.style.display = "none";
      });
      svg.appendChild(dot);
      svg.appendChild(hit);
    });

    wrap.appendChild(svg);
    wrap.appendChild(tooltip);
    container.appendChild(wrap);
  }

  function renderCategoryBars(container, cats) {
    container.innerHTML = "";
    if (!cats || cats.length === 0) {
      container.appendChild(el("div", { style: "height:190px;display:flex;align-items:center;justify-content:center;color:var(--hc-ink-soft);font-size:13px;" }, "No test categories billed yet."));
      return;
    }
    const maxC = Math.max(1, ...cats.map((c) => Number(c.test_count || 0)));
    const list = el("div", { style: "display:flex;flex-direction:column;gap:12px;margin-top:8px;" });
    const fills = ["#09677E", "#22B3BE", "#0D839D", "#F8BC3C", "#FD7C41", "#067647"];
    cats.slice(0, 6).forEach((c, idx) => {
      const row = el("div", { style: "display:flex;flex-direction:column;gap:5px;" });
      const top = el("div", { style: "display:flex;justify-content:space-between;font-size:12px;font-weight:600;" });
      top.appendChild(el("span", {}, String(c.category || "General")));
      top.appendChild(el("span", { class: "mono" }, String(c.test_count || 0)));
      const track = el("div", { style: "height:10px;border-radius:999px;background:#EAF4F6;overflow:hidden;" });
      const bar = el("div", { style: `height:100%;width:0%;border-radius:999px;background:${fills[idx % fills.length]};transition:width 700ms ${idx * 60}ms cubic-bezier(0.22,1,0.36,1);` });
      track.appendChild(bar);
      row.appendChild(top);
      row.appendChild(track);
      list.appendChild(row);
      const pct = Math.max(8, Math.round((Number(c.test_count || 0) / maxC) * 100));
      requestAnimationFrame(() => { bar.style.width = `${pct}%`; });
    });
    container.appendChild(list);
  }

  function renderDonut(container, completed, pending) {
    container.innerHTML = "";
    const total = Math.max(0, Number(completed || 0) + Number(pending || 0));
    const pct = total > 0 ? Math.round((completed / total) * 100) : 100;
    const r = 54, circ = 2 * Math.PI * r;
    const strokeComp = total > 0 ? (completed / total) * circ : circ;

    const svg = svgEl("svg", { viewBox: "0 0 140 140", style: "width:140px;height:140px;display:block;margin:0 auto;" });
    svg.appendChild(svgEl("circle", { cx: "70", cy: "70", r: String(r), fill: "none", stroke: "#FFF4DB", "stroke-width": "14" }));
    const arc = svgEl("circle", {
      cx: "70", cy: "70", r: String(r), fill: "none", stroke: "#067647",
      "stroke-width": "14", "stroke-linecap": "round",
      "stroke-dasharray": `0 ${circ}`, transform: "rotate(-90 70 70)",
      style: "transition:stroke-dasharray 850ms cubic-bezier(0.22,1,0.36,1);"
    });
    svg.appendChild(arc);
    const txt = svgEl("text", { x: "70", y: "68", "text-anchor": "middle", fill: "#0B3B45", "font-size": "24", "font-weight": "700" });
    txt.textContent = `${pct}%`;
    const sub = svgEl("text", { x: "70", y: "86", "text-anchor": "middle", fill: "#4A6670", "font-size": "12", "font-weight": "600" });
    sub.textContent = "Delivered";
    svg.appendChild(txt);
    svg.appendChild(sub);
    requestAnimationFrame(() => {
      arc.setAttribute("stroke-dasharray", `${strokeComp} ${circ}`);
    });
    container.appendChild(svg);
  }

  function renderCalendar(container, datesWithOrders) {
    container.innerHTML = "";
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const monthName = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    const hdr = el("div", { style: "display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;" });
    hdr.appendChild(el("strong", { style: "font-size:14px;" }, monthName));
    hdr.appendChild(el("span", { class: "badge badge-neutral" }, "Lab Schedule"));
    container.appendChild(hdr);

    const grid = el("div", { style: "display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:12px;" });
    ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].forEach((d) => {
      grid.appendChild(el("div", { style: "font-weight:600;color:var(--hc-ink-soft);padding:3px 0;" }, d));
    });
    for (let i = 0; i < firstDay; i++) grid.appendChild(el("div", {}));

    const orderDateKeys = Object.keys(datesWithOrders || {});
    for (let d = 1; d <= daysInMonth; d++) {
      const dd = String(d).padStart(2, "0");
      const mm = String(m + 1).padStart(2, "0");
      const dmy = `${dd}-${mm}-${y}`;
      const ymd = `${y}-${mm}-${dd}`;
      const hasOrders = (datesWithOrders && (datesWithOrders[dmy] || datesWithOrders[ymd])) || orderDateKeys.some((k) => k.startsWith(`${dd}-${mm}`));
      const isToday = d === now.getDate();
      const cell = el("div", {
        style: `height:28px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:${isToday ? "700" : "500"};background:${isToday ? "var(--hc-primary)" : hasOrders ? "var(--hc-aqua-soft)" : "transparent"};color:${isToday ? "#fff" : hasOrders ? "var(--hc-primary)" : "var(--hc-ink)"};`
      }, String(d));
      grid.appendChild(cell);
    }
    container.appendChild(grid);
  }

  return { renderRevenueChart, renderCategoryBars, renderDonut, renderCalendar };
})();
