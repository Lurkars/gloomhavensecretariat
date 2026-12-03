import{r as a}from"./chunk-ljqYbcVq.js";import{t}from"./chunk-COLcxiIx.js";import{j as l}from"./chunk-DsSMfuTu.js";import{l as ft}from"./chunk-KdSHxdLJ.js";import"./chunk-B9s-437b.js";import{ct as wl,d as Hl,h as Nl,i as Dl,j as Xa,k as Wl,nt as qr,st as wa,ut as zl,v as Pl,x as Rl}from"./chunk-BbL7ghe-.js";import{t as N}from"./chunk-DqReYx16.js";import{n as o}from"./chunk-DJiPQ8Tm.js";import{er as r}from"./main-7MCPUNHV.js";var gt=o(()=>({domains:/* @__PURE__ */ new Map,transitions:[]}),`createDefaultData`);var G=gt();var j={getDomains:o(()=>G.domains,`getDomains`),getTransitions:o(()=>G.transitions,`getTransitions`),setDomains:o(t=>{if(t)for(let e of t){let n=e.domain,o=(e.items??[]).map(c=>({label:c.label}));G.domains.set(n,{name:n,items:o})}},`setDomains`),setTransitions:o(t=>{t&&(G.transitions=t.filter(e=>e.from===e.to?(N.warn(`Cynefin: self-loop transition on domain "${e.from}" is not meaningful and will be skipped.`),!1):!0).map(e=>({from:e.from,to:e.to,label:e.label||void 0})))},`setTransitions`),getConfig:o(()=>ft(r(r({},Xa.cynefin),qr().cynefin)),`getConfig`),clear:o(()=>{Dl(),G=gt()},`clear`),setAccTitle:zl,getAccTitle:Wl,setDiagramTitle:Nl,getDiagramTitle:Hl,getAccDescription:Rl,setAccDescription:Pl};var Wt=o(t$1=>{t(t$1,j),j.setDomains(t$1.domains),j.setTransitions(t$1.transitions)},`populate`);var Rt={parse:o(async t=>{let e=await l(`cynefin`,t);N.debug(e),Wt(e)},`parse`)};function H(t){let e=t+1831565813|0;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}o(H,`seededRandom`);function $t(t){let e=0;for(let n=0;n<t.length;n++){let o=t.charCodeAt(n);e=(e<<5)-e+o,e|=0}return e}o($t,`hashString`);function bt(t,e){return typeof t==`number`&&Number.isFinite(t)&&t!==0?t:$t(e)}o(bt,`resolveSeed`);function wt(t,e,n,o){let c=t/2,m=o??t*.015,v=7,W=e/v,d=[];for(let a=0;a<=v;a++){let p=H(n+a*17)*m*2-m;d.push({x:c+p,y:a*W})}let D=`M${d[0].x},${d[0].y}`;for(let a=0;a<d.length-1;a++){let p=d[a],s=d[a+1],f=(p.y+s.y)/2,b=a%2===0?1:-1,h=m*1.5*b*H(n+a*31+7),R=p.x+h,F=f,V=s.x-h;D+=` C${R},${F} ${V},${f} ${s.x},${s.y}`}return D}o(wt,`generateFoldPath`);function Ct(t,e,n,o){let c=e/2,m=o??e*.015,v=7,W=t/v,d=[];for(let a=0;a<=v;a++){let p=H(n+a*23)*m*2-m;d.push({x:a*W,y:c+p})}let D=`M${d[0].x},${d[0].y}`;for(let a=0;a<d.length-1;a++){let p=d[a],s=d[a+1],f=(p.x+s.x)/2,b=a%2===0?1:-1,h=m*1.5*b*H(n+a*37+11),R=f,F=p.y+h,V=f,z=s.y-h;D+=` C${R},${F} ${V},${z} ${s.x},${s.y}`}return D}o(Ct,`generateHorizontalBoundary`);function vt(t,e){let n=t/2,o=e*.5,c=e,m=t*.03;return[`M${n},${o}`,`C${n+m},${o+(c-o)*.2}`,`${n-m*1.5},${o+(c-o)*.55}`,`${n+m*.5},${o+(c-o)*.75}`,`C${n-m},${o+(c-o)*.85}`,`${n+m*.3},${o+(c-o)*.95}`,`${n},${c}`].join(` `)}o(vt,`generateCliffPath`);function Dt(t,e,n,o){return[`M${t-n},${e}`,`A${n},${o} 0 1,1 ${t+n},${e}`,`A${n},${o} 0 1,1 ${t-n},${e}`,`Z`].join(` `)}o(Dt,`generateConfusionPath`);var xt={complex:{model:`Probe → Sense → Respond`,practice:`Emergent Practices`},complicated:{model:`Sense → Analyse → Respond`,practice:`Good Practices`},clear:{model:`Sense → Categorise → Respond`,practice:`Best Practices`},chaotic:{model:`Act → Sense → Respond`,practice:`Novel Practices`},confusion:{model:``,practice:`Disorder`}};var Ft=o((t,e)=>{let n=t/2,o=e/2;return{complex:{cx:n/2,cy:o/2,x:0,y:0,w:n,h:o},complicated:{cx:n+n/2,cy:o/2,x:n,y:0,w:n,h:o},chaotic:{cx:n/2,cy:o+o/2,x:0,y:o,w:n,h:o},clear:{cx:n+n/2,cy:o+o/2,x:n,y:o,w:n,h:o},confusion:{cx:n,cy:o,x:n*.7,y:o*.7,w:n*.6,h:o*.6}}},`getDomainLayouts`);var Vt=o(()=>{let t=wa(),e=qr();return ft(t,e.themeVariables).cynefin},`getCynefinDomainColors`);var J=3;var Et={draw:o((t,e,n,o)=>{let c=o.db,m=c.getDomains(),v=c.getTransitions(),W=c.getDiagramTitle(),d=c.getAccTitle(),D=c.getAccDescription(),a$1=c.getConfig(),p=Vt();N.debug(`Rendering Cynefin diagram`);let s=a$1.width,f=a$1.height,b=a$1.padding,h=a$1.showDomainDescriptions,R=a$1.boundaryAmplitude,F=s+b*2,V=f+b*2,z={complex:p.complexBg,complicated:p.complicatedBg,clear:p.clearBg,chaotic:p.chaoticBg,confusion:p.confusionBg},k=a(e);wl(k,V,F,a$1.useMaxWidth??!0),k.attr(`viewBox`,`0 0 ${F} ${V}`),d&&k.append(`title`).text(d),D&&k.append(`desc`).text(D);let T=k.append(`g`).attr(`transform`,`translate(${b}, ${b})`),_=Ft(s,f),K=bt(a$1.seed,e),kt=T.append(`g`).attr(`class`,`cynefin-backgrounds`),q=[`complex`,`complicated`,`chaotic`,`clear`];for(let l of q){let i=_[l];kt.append(`rect`).attr(`class`,`cynefinDomain`).attr(`x`,i.x).attr(`y`,i.y).attr(`width`,i.w).attr(`height`,i.h).attr(`fill`,z[l]).attr(`fill-opacity`,.4).attr(`stroke`,`none`)}let U=T.append(`g`).attr(`class`,`cynefin-boundaries`);U.append(`path`).attr(`class`,`cynefinBoundary`).attr(`d`,wt(s,f,K,R)).attr(`fill`,`none`),U.append(`path`).attr(`class`,`cynefinBoundary`).attr(`d`,Ct(s,f,K+100,R)).attr(`fill`,`none`),U.append(`path`).attr(`class`,`cynefinCliff`).attr(`d`,vt(s,f)).attr(`fill`,`none`);let Tt=s*.15,At=f*.15;T.append(`path`).attr(`class`,`cynefinConfusion`).attr(`d`,Dt(s/2,f/2,Tt,At)).attr(`fill`,z.confusion).attr(`fill-opacity`,.5);let tt=T.append(`g`).attr(`class`,`cynefin-labels`);for(let l of q){let i=_[l];tt.append(`text`).attr(`class`,`cynefinDomainLabel`).attr(`x`,i.cx).attr(`y`,h?i.cy-30:i.cy).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`middle`).text(l.charAt(0).toUpperCase()+l.slice(1))}if(tt.append(`text`).attr(`class`,`cynefinDomainLabel`).attr(`x`,s/2).attr(`y`,h?f/2-10:f/2).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`middle`).text(`Confusion`),h){let l=T.append(`g`).attr(`class`,`cynefin-subtitles`);for(let i of q){let u=_[i],y=xt[i];l.append(`text`).attr(`class`,`cynefinSubtitle`).attr(`x`,u.cx).attr(`y`,u.cy-10).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`middle`).text(y.model),l.append(`text`).attr(`class`,`cynefinSubtitle`).attr(`x`,u.cx).attr(`y`,u.cy+5).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`middle`).text(y.practice)}l.append(`text`).attr(`class`,`cynefinSubtitle`).attr(`x`,s/2).attr(`y`,f/2+8).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`middle`).text(xt.confusion.practice)}let et=T.append(`g`).attr(`class`,`cynefin-items`),A=26;for(let l of[`complex`,`complicated`,`chaotic`,`clear`,`confusion`]){let i=m.get(l);if(!i||i.items.length===0)continue;let u=_[l],y=l===`confusion`,L=i.items,N=0;y&&i.items.length>J&&(N=i.items.length-J,L=i.items.slice(0,J));let B;if(y){let g=h?22:14;B=u.cy+g}else B=u.cy+(h?25:15);if([...L].forEach((g,S)=>{let w=B+S*30,M=et.append(`g`),P=M.append(`text`).attr(`class`,`cynefinItemText`).attr(`x`,0).attr(`y`,A/2).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`central`).text(g.label),$=g.label.length*7,x=P.node();if(x&&typeof x.getBBox==`function`){let Y=x.getBBox();Y.width>0&&($=Y.width)}let C=$+20,I=u.cx-C/2;M.attr(`transform`,`translate(${I}, ${w})`),M.insert(`rect`,`text`).attr(`class`,`cynefinItem`).attr(`x`,0).attr(`y`,0).attr(`width`,C).attr(`height`,A).attr(`rx`,4).attr(`ry`,4).attr(`fill`,z[l]).attr(`fill-opacity`,.95),P.attr(`x`,C/2).attr(`y`,A/2)}),N>0){let g=B+L.length*30,S=`+${N} more`,w=et.append(`g`),M=w.append(`text`).attr(`class`,`cynefinItemText`).attr(`x`,0).attr(`y`,A/2).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`central`).text(S),P=S.length*7,$=M.node();if($&&typeof $.getBBox==`function`){let I=$.getBBox();I.width>0&&(P=I.width)}let x=P+20,C=u.cx-x/2;w.attr(`transform`,`translate(${C}, ${g})`),w.insert(`rect`,`text`).attr(`class`,`cynefinItemOverflow`).attr(`x`,0).attr(`y`,0).attr(`width`,x).attr(`height`,A).attr(`rx`,4).attr(`ry`,4).attr(`fill`,z[l]).attr(`fill-opacity`,.6),M.attr(`x`,x/2).attr(`y`,A/2)}}if(v.length>0){let l=k.select(`defs`).empty()?k.append(`defs`):k.select(`defs`),i=`cynefin-arrow-${e}`;l.append(`marker`).attr(`id`,i).attr(`viewBox`,`0 0 10 10`).attr(`refX`,9).attr(`refY`,5).attr(`markerWidth`,6).attr(`markerHeight`,6).attr(`orient`,`auto-start-reverse`).append(`path`).attr(`d`,`M 0 0 L 10 5 L 0 10 z`).attr(`class`,`cynefinArrowHead`);let u=T.append(`g`).attr(`class`,`cynefin-arrows`);v.forEach(y=>{let L=_[y.from],N$1=_[y.to];if(!L||!N$1)return;if(y.from===y.to){N.warn(`Cynefin renderer: skipping self-loop on domain "${y.from}"`);return}let B=L.cx,g=L.cy,S=N$1.cx,w=N$1.cy,M=(B+S)/2,P=(g+w)/2,$=S-B,x=w-g,C=Math.sqrt($*$+x*x),I=C*.15,Y=-x/C,St=$/C,ot=M+Y*I,at=P+St*I;u.append(`path`).attr(`class`,`cynefinArrowLine`).attr(`d`,`M${B},${g} Q${ot},${at} ${S},${w}`).attr(`fill`,`none`).attr(`marker-end`,`url(#${i})`),y.label&&u.append(`text`).attr(`class`,`cynefinArrowLabel`).attr(`x`,ot).attr(`y`,at-6).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`auto`).text(y.label)})}W&&T.append(`text`).attr(`class`,`cynefinTitle`).attr(`x`,s/2).attr(`y`,-b/2).attr(`text-anchor`,`middle`).attr(`dominant-baseline`,`middle`).text(W)},`draw`)};var Ht=o(()=>{let t=wa(),e=qr();return ft(t,e.themeVariables).cynefin},`getCynefinTheme`);var Jt={parser:Rt,db:j,renderer:Et,styles:o(()=>{let t=Ht();return`
	.cynefinDomain {
		stroke: none;
	}
	.cynefinDomainLabel {
		font-size: ${t.domainFontSize}px;
		font-weight: bold;
		fill: ${t.labelColor};
	}
	.cynefinSubtitle {
		font-size: ${t.itemFontSize-1}px;
		fill: ${t.textColor};
		font-style: italic;
	}
	.cynefinItem {
		fill-opacity: 0.95;
		stroke: ${t.boundaryColor};
		stroke-width: 1;
	}
	.cynefinItemText {
		font-size: ${t.itemFontSize}px;
		fill: ${t.textColor};
	}
	.cynefinItemOverflow {
		fill-opacity: 0.6;
		stroke: ${t.boundaryColor};
		stroke-width: 1;
		stroke-dasharray: 3 2;
	}
	.cynefinBoundary {
		stroke: ${t.boundaryColor};
		stroke-width: ${t.boundaryWidth};
		stroke-dasharray: 6 3;
	}
	.cynefinCliff {
		stroke: ${t.cliffColor};
		stroke-width: ${t.cliffWidth};
	}
	.cynefinConfusion {
		stroke: ${t.boundaryColor};
		stroke-width: 1.5;
		stroke-dasharray: 4 2;
	}
	.cynefinArrowLine {
		stroke: ${t.arrowColor};
		stroke-width: ${t.arrowWidth};
		fill: none;
	}
	.cynefinArrowHead {
		fill: ${t.arrowColor};
		stroke: none;
	}
	.cynefinArrowLabel {
		font-size: ${t.itemFontSize-1}px;
		fill: ${t.textColor};
	}
	.cynefinTitle {
		font-size: ${t.domainFontSize+2}px;
		font-weight: bold;
		fill: ${t.labelColor};
	}
	`},`styles`)};export{Jt as diagram};
//# debugId=f94219ab-8aaa-54da-8977-5ca7043f2e33
//# sourceMappingURL=chunk-BGK-Hdme.js.map