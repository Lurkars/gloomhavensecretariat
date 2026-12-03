import{n as R}from"./chunk-BdfbmxSp.js";import{t as d}from"./chunk-DBZyjMOQ.js";import{t as g}from"./chunk-CYM_WLeZ.js";import{a as x,i as M}from"./chunk-ljqYbcVq.js";import{t as l}from"./chunk-DcqWwnb1.js";import"./chunk-CWpnMe8C.js";import"./chunk-BLxa3OrU.js";import"./chunk-BXz-lh69.js";import"./chunk-DKwUjBvQ.js";import"./chunk-BhRjsyF3.js";import"./chunk--ZopApL3.js";import{a,i as _,n as O,o as s}from"./chunk-z31dw_ej.js";import"./chunk-mYBn1m_z.js";import"./chunk-Bamvf2P8.js";import{a as Pt,c as co}from"./chunk-KdSHxdLJ.js";import"./chunk-B9s-437b.js";import{M as Xn,d as Hl,h as Nl,i as Dl,k as Wl,lt as xo,u as Gt,ut as zl,v as Pl,x as Rl}from"./chunk-BbL7ghe-.js";import{r as le$1,t as N}from"./chunk-DqReYx16.js";import{n as o}from"./chunk-DJiPQ8Tm.js";import"./main-7MCPUNHV.js";var Lt=(function(){var t=o(function(M,o,d,i){for(d=d||{},i=M.length;i--;d[M[i]]=o);return d},`o`),e=[1,2],n=[1,3],s=[1,4],h=[2,4],c=[1,9],p=[1,11],S=[1,16],a=[1,17],m=[1,18],b=[1,19],x=[1,33],L=[1,20],O=[1,21],D=[1,22],f=[1,23],w=[1,24],E=[1,26],F=[1,27],I=[1,28],P=[1,29],v=[1,30],V=[1,31],at=[1,32],nt=[1,35],ot=[1,36],lt=[1,37],ct=[1,38],z=[1,34],g=[1,4,5,16,17,19,21,22,24,25,26,27,28,29,33,35,37,38,41,45,48,51,52,53,54,57],ht=[1,4,5,14,15,16,17,19,21,22,24,25,26,27,28,29,33,35,37,38,39,40,41,45,48,51,52,53,54,57],Ot=[4,5,16,17,19,21,22,24,25,26,27,28,29,33,35,37,38,41,45,48,51,52,53,54,57],kt={trace:o(function(){},`trace`),yy:{},symbols_:{error:2,start:3,SPACE:4,NL:5,SD:6,document:7,line:8,statement:9,classDefStatement:10,styleStatement:11,cssClassStatement:12,idStatement:13,DESCR:14,"-->":15,HIDE_EMPTY:16,scale:17,WIDTH:18,COMPOSIT_STATE:19,STRUCT_START:20,STRUCT_STOP:21,STATE_DESCR:22,AS:23,ID:24,FORK:25,JOIN:26,CHOICE:27,CONCURRENT:28,note:29,notePosition:30,NOTE_TEXT:31,direction:32,acc_title:33,acc_title_value:34,acc_descr:35,acc_descr_value:36,acc_descr_multiline_value:37,CLICK:38,STRING:39,HREF:40,classDef:41,CLASSDEF_ID:42,CLASSDEF_STYLEOPTS:43,DEFAULT:44,style:45,STYLE_IDS:46,STYLEDEF_STYLEOPTS:47,class:48,CLASSENTITY_IDS:49,STYLECLASS:50,direction_tb:51,direction_bt:52,direction_rl:53,direction_lr:54,eol:55,";":56,EDGE_STATE:57,STYLE_SEPARATOR:58,left_of:59,right_of:60,$accept:0,$end:1},terminals_:{2:`error`,4:`SPACE`,5:`NL`,6:`SD`,14:`DESCR`,15:`-->`,16:`HIDE_EMPTY`,17:`scale`,18:`WIDTH`,19:`COMPOSIT_STATE`,20:`STRUCT_START`,21:`STRUCT_STOP`,22:`STATE_DESCR`,23:`AS`,24:`ID`,25:`FORK`,26:`JOIN`,27:`CHOICE`,28:`CONCURRENT`,29:`note`,31:`NOTE_TEXT`,33:`acc_title`,34:`acc_title_value`,35:`acc_descr`,36:`acc_descr_value`,37:`acc_descr_multiline_value`,38:`CLICK`,39:`STRING`,40:`HREF`,41:`classDef`,42:`CLASSDEF_ID`,43:`CLASSDEF_STYLEOPTS`,44:`DEFAULT`,45:`style`,46:`STYLE_IDS`,47:`STYLEDEF_STYLEOPTS`,48:`class`,49:`CLASSENTITY_IDS`,50:`STYLECLASS`,51:`direction_tb`,52:`direction_bt`,53:`direction_rl`,54:`direction_lr`,56:`;`,57:`EDGE_STATE`,58:`STYLE_SEPARATOR`,59:`left_of`,60:`right_of`},productions_:[0,[3,2],[3,2],[3,2],[7,0],[7,2],[8,2],[8,1],[8,1],[9,1],[9,1],[9,1],[9,1],[9,2],[9,3],[9,4],[9,1],[9,2],[9,1],[9,4],[9,3],[9,6],[9,1],[9,1],[9,1],[9,1],[9,4],[9,4],[9,1],[9,2],[9,2],[9,1],[9,5],[9,5],[10,3],[10,3],[11,3],[12,3],[32,1],[32,1],[32,1],[32,1],[55,1],[55,1],[13,1],[13,1],[13,3],[13,3],[30,1],[30,1]],performAction:o(function(o,d,i,y,k,r,K){var l=r.length-1;switch(k){case 3:return y.setRootDoc(r[l]),r[l];case 4:this.$=[];break;case 5:r[l]!=`nl`&&(r[l-1].push(r[l]),this.$=r[l-1]);break;case 6:case 7:this.$=r[l];break;case 8:this.$=`nl`;break;case 12:this.$=r[l];break;case 13:let ut=r[l-1];ut.description=y.trimColon(r[l]),this.$=ut;break;case 14:this.$={stmt:`relation`,state1:r[l-2],state2:r[l]};break;case 15:let ft=y.trimColon(r[l]);this.$={stmt:`relation`,state1:r[l-3],state2:r[l-1],description:ft};break;case 19:this.$={stmt:`state`,id:r[l-3],type:`default`,description:``,doc:r[l-1]};break;case 20:var B=r[l],G=r[l-2].trim();if(r[l].match(`:`)){var Q=r[l].split(`:`);B=Q[0],G=[G,Q[1]]}this.$={stmt:`state`,id:B,type:`default`,description:G};break;case 21:this.$={stmt:`state`,id:r[l-3],type:`default`,description:r[l-5],doc:r[l-1]};break;case 22:this.$={stmt:`state`,id:r[l],type:`fork`};break;case 23:this.$={stmt:`state`,id:r[l],type:`join`};break;case 24:this.$={stmt:`state`,id:r[l],type:`choice`};break;case 25:this.$={stmt:`state`,id:y.getDividerId(),type:`divider`};break;case 26:this.$={stmt:`state`,id:r[l-1].trim(),note:{position:r[l-2].trim(),text:r[l].trim()}};break;case 29:this.$=r[l].trim(),y.setAccTitle(this.$);break;case 30:case 31:this.$=r[l].trim(),y.setAccDescription(this.$);break;case 32:this.$={stmt:`click`,id:r[l-3],url:r[l-2],tooltip:r[l-1]};break;case 33:this.$={stmt:`click`,id:r[l-3],url:r[l-1],tooltip:``};break;case 34:case 35:this.$={stmt:`classDef`,id:r[l-1].trim(),classes:r[l].trim()};break;case 36:this.$={stmt:`style`,id:r[l-1].trim(),styleClass:r[l].trim()};break;case 37:this.$={stmt:`applyClass`,id:r[l-1].trim(),styleClass:r[l].trim()};break;case 38:y.setDirection(`TB`),this.$={stmt:`dir`,value:`TB`};break;case 39:y.setDirection(`BT`),this.$={stmt:`dir`,value:`BT`};break;case 40:y.setDirection(`RL`),this.$={stmt:`dir`,value:`RL`};break;case 41:y.setDirection(`LR`),this.$={stmt:`dir`,value:`LR`};break;case 44:case 45:this.$={stmt:`state`,id:r[l].trim(),type:`default`,description:``};break;case 46:this.$={stmt:`state`,id:r[l-2].trim(),classes:[r[l].trim()],type:`default`,description:``};break;case 47:this.$={stmt:`state`,id:r[l-2].trim(),classes:[r[l].trim()],type:`default`,description:``}}},`anonymous`),table:[{3:1,4:e,5:n,6:s},{1:[3]},{3:5,4:e,5:n,6:s},{3:6,4:e,5:n,6:s},t([1,4,5,16,17,19,22,24,25,26,27,28,29,33,35,37,38,41,45,48,51,52,53,54,57],h,{7:7}),{1:[2,1]},{1:[2,2]},{1:[2,3],4:c,5:p,8:8,9:10,10:12,11:13,12:14,13:15,16:S,17:a,19:m,22:b,24:x,25:L,26:O,27:D,28:f,29:w,32:25,33:E,35:F,37:I,38:P,41:v,45:V,48:at,51:nt,52:ot,53:lt,54:ct,57:z},t(g,[2,5]),{9:39,10:12,11:13,12:14,13:15,16:S,17:a,19:m,22:b,24:x,25:L,26:O,27:D,28:f,29:w,32:25,33:E,35:F,37:I,38:P,41:v,45:V,48:at,51:nt,52:ot,53:lt,54:ct,57:z},t(g,[2,7]),t(g,[2,8]),t(g,[2,9]),t(g,[2,10]),t(g,[2,11]),t(g,[2,12],{14:[1,40],15:[1,41]}),t(g,[2,16]),{18:[1,42]},t(g,[2,18],{20:[1,43]}),{23:[1,44]},t(g,[2,22]),t(g,[2,23]),t(g,[2,24]),t(g,[2,25]),{30:45,31:[1,46],59:[1,47],60:[1,48]},t(g,[2,28]),{34:[1,49]},{36:[1,50]},t(g,[2,31]),{13:51,24:x,57:z},{42:[1,52],44:[1,53]},{46:[1,54]},{49:[1,55]},t(ht,[2,44],{58:[1,56]}),t(ht,[2,45],{58:[1,57]}),t(g,[2,38]),t(g,[2,39]),t(g,[2,40]),t(g,[2,41]),t(g,[2,6]),t(g,[2,13]),{13:58,24:x,57:z},t(g,[2,17]),t(Ot,h,{7:59}),{24:[1,60]},{24:[1,61]},{23:[1,62]},{24:[2,48]},{24:[2,49]},t(g,[2,29]),t(g,[2,30]),{39:[1,63],40:[1,64]},{43:[1,65]},{43:[1,66]},{47:[1,67]},{50:[1,68]},{24:[1,69]},{24:[1,70]},t(g,[2,14],{14:[1,71]}),{4:c,5:p,8:8,9:10,10:12,11:13,12:14,13:15,16:S,17:a,19:m,21:[1,72],22:b,24:x,25:L,26:O,27:D,28:f,29:w,32:25,33:E,35:F,37:I,38:P,41:v,45:V,48:at,51:nt,52:ot,53:lt,54:ct,57:z},t(g,[2,20],{20:[1,73]}),{31:[1,74]},{24:[1,75]},{39:[1,76]},{39:[1,77]},t(g,[2,34]),t(g,[2,35]),t(g,[2,36]),t(g,[2,37]),t(ht,[2,46]),t(ht,[2,47]),t(g,[2,15]),t(g,[2,19]),t(Ot,h,{7:78}),t(g,[2,26]),t(g,[2,27]),{5:[1,79]},{5:[1,80]},{4:c,5:p,8:8,9:10,10:12,11:13,12:14,13:15,16:S,17:a,19:m,21:[1,81],22:b,24:x,25:L,26:O,27:D,28:f,29:w,32:25,33:E,35:F,37:I,38:P,41:v,45:V,48:at,51:nt,52:ot,53:lt,54:ct,57:z},t(g,[2,32]),t(g,[2,33]),t(g,[2,21])],defaultActions:{5:[2,1],6:[2,2],47:[2,48],48:[2,49]},parseError:o(function(o,d){if(d.recoverable)this.trace(o);else{var i=new Error(o);throw i.hash=d,i}},`parseError`),parse:o(function(o$1){var d=this,i=[0],y=[],k=[null],r=[],K=this.table,l=``,B=0,G=0,Q=0,ut=2,ft=1,Ee=r.slice.call(arguments,1),_=Object.create(this.lexer),U={yy:{}};for(var Tt in this.yy)Object.prototype.hasOwnProperty.call(this.yy,Tt)&&(U.yy[Tt]=this.yy[Tt]);_.setInput(o$1,U.yy),U.yy.lexer=_,U.yy.parser=this,typeof _.yylloc>`u`&&(_.yylloc={});var Et=_.yylloc;r.push(Et);var _e=_.options&&_.options.ranges;typeof U.yy.parseError==`function`?this.parseError=U.yy.parseError:this.parseError=Object.getPrototypeOf(this).parseError;function ve(N){i.length=i.length-2*N,k.length=k.length-N,r.length=r.length-N}o(ve,`popStack`);function Rt(){var N=y.pop()||_.lex()||ft;return typeof N!=`number`&&(N instanceof Array&&(y=N,N=y.pop()),N=d.symbols_[N]||N),N}o(Rt,`lex`);for(var C,_t,H,R,vt,X={},pt,Y,$t,St;;){if(H=i[i.length-1],this.defaultActions[H]?R=this.defaultActions[H]:((C===null||typeof C>`u`)&&(C=Rt()),R=K[H]&&K[H][C]),typeof R>`u`||!R.length||!R[0]){var Dt=``;St=[];for(pt in K[H])this.terminals_[pt]&&pt>ut&&St.push(`'`+this.terminals_[pt]+`'`);_.showPosition?Dt=`Parse error on line `+(B+1)+`:
`+_.showPosition()+`
Expecting `+St.join(`, `)+`, got '`+(this.terminals_[C]||C)+`'`:Dt=`Parse error on line `+(B+1)+`: Unexpected `+(C==ft?`end of input`:`'`+(this.terminals_[C]||C)+`'`),this.parseError(Dt,{text:_.match,token:this.terminals_[C]||C,line:_.yylineno,loc:Et,expected:St})}if(R[0]instanceof Array&&R.length>1)throw new Error(`Parse Error: multiple actions possible at state: `+H+`, token: `+C);switch(R[0]){case 1:i.push(C),k.push(_.yytext),r.push(_.yylloc),i.push(R[1]),C=null,_t?(C=_t,_t=null):(G=_.yyleng,l=_.yytext,B=_.yylineno,Et=_.yylloc,Q>0&&Q--);break;case 2:if(Y=this.productions_[R[1]][1],X.$=k[k.length-Y],X._$={first_line:r[r.length-(Y||1)].first_line,last_line:r[r.length-1].last_line,first_column:r[r.length-(Y||1)].first_column,last_column:r[r.length-1].last_column},_e&&(X._$.range=[r[r.length-(Y||1)].range[0],r[r.length-1].range[1]]),vt=this.performAction.apply(X,[l,G,B,U.yy,R[1],k,r].concat(Ee)),typeof vt<`u`)return vt;Y&&(i=i.slice(0,-1*Y*2),k=k.slice(0,-1*Y),r=r.slice(0,-1*Y)),i.push(this.productions_[R[1]][0]),k.push(X.$),r.push(X._$),$t=K[i[i.length-2]][i[i.length-1]],i.push($t);break;case 3:return!0}}return!0},`parse`)};kt.lexer=(function(){return{EOF:1,parseError:o(function(d,i){if(this.yy.parser)this.yy.parser.parseError(d,i);else throw new Error(d)},`parseError`),setInput:o(function(o,d){return this.yy=d||this.yy||{},this._input=o,this._more=this._backtrack=this.done=!1,this.yylineno=this.yyleng=0,this.yytext=this.matched=this.match=``,this.conditionStack=[`INITIAL`],this.yylloc={first_line:1,first_column:0,last_line:1,last_column:0},this.options.ranges&&(this.yylloc.range=[0,0]),this.offset=0,this},`setInput`),input:o(function(){var o=this._input[0];this.yytext+=o,this.yyleng++,this.offset++,this.match+=o,this.matched+=o;return o.match(/(?:\r\n?|\n).*/g)?(this.yylineno++,this.yylloc.last_line++):this.yylloc.last_column++,this.options.ranges&&this.yylloc.range[1]++,this._input=this._input.slice(1),o},`input`),unput:o(function(o){var d=o.length,i=o.split(/(?:\r\n?|\n)/g);this._input=o+this._input,this.yytext=this.yytext.substr(0,this.yytext.length-d),this.offset-=d;var y=this.match.split(/(?:\r\n?|\n)/g);this.match=this.match.substr(0,this.match.length-1),this.matched=this.matched.substr(0,this.matched.length-1),i.length-1&&(this.yylineno-=i.length-1);var k=this.yylloc.range;return this.yylloc={first_line:this.yylloc.first_line,last_line:this.yylineno+1,first_column:this.yylloc.first_column,last_column:i?(i.length===y.length?this.yylloc.first_column:0)+y[y.length-i.length].length-i[0].length:this.yylloc.first_column-d},this.options.ranges&&(this.yylloc.range=[k[0],k[0]+this.yyleng-d]),this.yyleng=this.yytext.length,this},`unput`),more:o(function(){return this._more=!0,this},`more`),reject:o(function(){if(this.options.backtrack_lexer)this._backtrack=!0;else return this.parseError(`Lexical error on line `+(this.yylineno+1)+`. You can only invoke reject() in the lexer when the lexer is of the backtracking persuasion (options.backtrack_lexer = true).
`+this.showPosition(),{text:``,token:null,line:this.yylineno});return this},`reject`),less:o(function(o){this.unput(this.match.slice(o))},`less`),pastInput:o(function(){var o=this.matched.substr(0,this.matched.length-this.match.length);return(o.length>20?`...`:``)+o.substr(-20).replace(/\n/g,``)},`pastInput`),upcomingInput:o(function(){var o=this.match;return o.length<20&&(o+=this._input.substr(0,20-o.length)),(o.substr(0,20)+(o.length>20?`...`:``)).replace(/\n/g,``)},`upcomingInput`),showPosition:o(function(){var o=this.pastInput(),d=new Array(o.length+1).join(`-`);return o+this.upcomingInput()+`
`+d+`^`},`showPosition`),test_match:o(function(o,d){var i,y,k;if(this.options.backtrack_lexer&&(k={yylineno:this.yylineno,yylloc:{first_line:this.yylloc.first_line,last_line:this.last_line,first_column:this.yylloc.first_column,last_column:this.yylloc.last_column},yytext:this.yytext,match:this.match,matches:this.matches,matched:this.matched,yyleng:this.yyleng,offset:this.offset,_more:this._more,_input:this._input,yy:this.yy,conditionStack:this.conditionStack.slice(0),done:this.done},this.options.ranges&&(k.yylloc.range=this.yylloc.range.slice(0))),y=o[0].match(/(?:\r\n?|\n).*/g),y&&(this.yylineno+=y.length),this.yylloc={first_line:this.yylloc.last_line,last_line:this.yylineno+1,first_column:this.yylloc.last_column,last_column:y?y[y.length-1].length-y[y.length-1].match(/\r?\n?/)[0].length:this.yylloc.last_column+o[0].length},this.yytext+=o[0],this.match+=o[0],this.matches=o,this.yyleng=this.yytext.length,this.options.ranges&&(this.yylloc.range=[this.offset,this.offset+=this.yyleng]),this._more=!1,this._backtrack=!1,this._input=this._input.slice(o[0].length),this.matched+=o[0],i=this.performAction.call(this,this.yy,this,d,this.conditionStack[this.conditionStack.length-1]),this.done&&this._input&&(this.done=!1),i)return i;if(this._backtrack){for(var r in k)this[r]=k[r];return!1}return!1},`test_match`),next:o(function(){if(this.done)return this.EOF;this._input||(this.done=!0);var o,d,i,y;this._more||(this.yytext=``,this.match=``);for(var k=this._currentRules(),r=0;r<k.length;r++)if(i=this._input.match(this.rules[k[r]]),i&&(!d||i[0].length>d[0].length)){if(d=i,y=r,this.options.backtrack_lexer){if(o=this.test_match(i,k[r]),o!==!1)return o;if(this._backtrack){d=!1;continue}else return!1}else if(!this.options.flex)break}return d?(o=this.test_match(d,k[y]),o!==!1?o:!1):this._input===``?this.EOF:this.parseError(`Lexical error on line `+(this.yylineno+1)+`. Unrecognized text.
`+this.showPosition(),{text:``,token:null,line:this.yylineno})},`next`),lex:o(function(){return this.next()||this.lex()},`lex`),begin:o(function(d){this.conditionStack.push(d)},`begin`),popState:o(function(){return this.conditionStack.length-1>0?this.conditionStack.pop():this.conditionStack[0]},`popState`),_currentRules:o(function(){return this.conditionStack.length&&this.conditionStack[this.conditionStack.length-1]?this.conditions[this.conditionStack[this.conditionStack.length-1]].rules:this.conditions.INITIAL.rules},`_currentRules`),topState:o(function(d){return d=this.conditionStack.length-1-Math.abs(d||0),d>=0?this.conditionStack[d]:`INITIAL`},`topState`),pushState:o(function(d){this.begin(d)},`pushState`),stateStackSize:o(function(){return this.conditionStack.length},`stateStackSize`),options:{"case-insensitive":!0},performAction:o(function(d,i,y,k){function r(){let l=i.yytext.indexOf(`%%`);if(l===0)return!1;if(l>0){let B=i.yytext.slice(0,l),G=i.yytext.slice(l);G&&d.lexer.unput(G),i.yytext=B}return!0}o(r,`processId`);switch(y){case 0:return 38;case 1:return 40;case 2:return 39;case 3:return 44;case 4:return 51;case 5:return 52;case 6:return 53;case 7:return 54;case 8:return 5;case 9:break;case 10:break;case 11:break;case 12:break;case 13:return this.pushState(`SCALE`),17;case 14:return 18;case 15:this.popState();break;case 16:return this.begin(`acc_title`),33;case 17:return this.popState(),`acc_title_value`;case 18:return this.begin(`acc_descr`),35;case 19:return this.popState(),`acc_descr_value`;case 20:this.begin(`acc_descr_multiline`);break;case 21:this.popState();break;case 22:return`acc_descr_multiline_value`;case 23:return this.pushState(`CLASSDEF`),41;case 24:return this.popState(),this.pushState(`CLASSDEFID`),`DEFAULT_CLASSDEF_ID`;case 25:return this.popState(),this.pushState(`CLASSDEFID`),42;case 26:return this.popState(),43;case 27:return this.pushState(`CLASS`),48;case 28:return this.popState(),this.pushState(`CLASS_STYLE`),49;case 29:return this.popState(),50;case 30:return this.pushState(`STYLE`),45;case 31:return this.popState(),this.pushState(`STYLEDEF_STYLES`),46;case 32:return this.popState(),47;case 33:return this.pushState(`SCALE`),17;case 34:return 18;case 35:this.popState();break;case 36:this.pushState(`STATE`);break;case 37:return this.popState(),i.yytext=i.yytext.slice(0,-8).trim(),25;case 38:return this.popState(),i.yytext=i.yytext.slice(0,-8).trim(),26;case 39:return this.popState(),i.yytext=i.yytext.slice(0,-10).trim(),27;case 40:return this.popState(),i.yytext=i.yytext.slice(0,-8).trim(),25;case 41:return this.popState(),i.yytext=i.yytext.slice(0,-8).trim(),26;case 42:return this.popState(),i.yytext=i.yytext.slice(0,-10).trim(),27;case 43:return 51;case 44:return 52;case 45:return 53;case 46:return 54;case 47:this.pushState(`STATE_STRING`);break;case 48:return this.pushState(`STATE_ID`),`AS`;case 49:if(!r())return;return this.popState(),`ID`;case 50:this.popState();break;case 51:return`STATE_DESCR`;case 52:throw new Error(`Error: State name must be a single word. Found: "`+i.yytext.trim()+`"`);case 53:return 19;case 54:this.popState();break;case 55:return this.popState(),this.pushState(`struct`),20;case 56:return this.popState(),21;case 57:break;case 58:return this.begin(`NOTE`),29;case 59:return this.popState(),this.pushState(`NOTE_ID`),59;case 60:return this.popState(),this.pushState(`NOTE_ID`),60;case 61:this.popState(),this.pushState(`FLOATING_NOTE`);break;case 62:return this.popState(),this.pushState(`FLOATING_NOTE_ID`),`AS`;case 63:break;case 64:return`NOTE_TEXT`;case 65:if(!r())return;return this.popState(),`ID`;case 66:if(!r())return;return this.popState(),this.pushState(`NOTE_TEXT`),24;case 67:return this.popState(),i.yytext=i.yytext.substr(2).trim(),31;case 68:return this.popState(),i.yytext=i.yytext.slice(0,-8).trim(),31;case 69:return 6;case 70:return 6;case 71:return 16;case 72:return 57;case 73:return r()?24:void 0;case 74:return i.yytext=i.yytext.trim(),14;case 75:return 15;case 76:return 28;case 77:return 58;case 78:return 5;case 79:return`INVALID`}},`anonymous`),rules:[/^(?:click\b)/i,/^(?:href\b)/i,/^(?:"[^"]*")/i,/^(?:default\b)/i,/^(?:.*direction\s+TB[^\n]*)/i,/^(?:.*direction\s+BT[^\n]*)/i,/^(?:.*direction\s+RL[^\n]*)/i,/^(?:.*direction\s+LR[^\n]*)/i,/^(?:[\n]+)/i,/^(?:[\s]+)/i,/^(?:((?!\n)\s)+)/i,/^(?:#[^\n]*)/i,/^(?:%%(?!\{)[^\n]*)/i,/^(?:scale\s+)/i,/^(?:\d+)/i,/^(?:\s+width\b)/i,/^(?:accTitle\s*:\s*)/i,/^(?:(?!\n||)*[^\n]*)/i,/^(?:accDescr\s*:\s*)/i,/^(?:(?!\n||)*[^\n]*)/i,/^(?:accDescr\s*\{\s*)/i,/^(?:[\}])/i,/^(?:[^\}]*)/i,/^(?:classDef\s+)/i,/^(?:DEFAULT\s+)/i,/^(?:\w+\s+)/i,/^(?:[^\n]*)/i,/^(?:class\s+)/i,/^(?:(\w+)+((,\s*\w+)*))/i,/^(?:[^\n]*)/i,/^(?:style\s+)/i,/^(?:[\w,]+\s+)/i,/^(?:[^\n]*)/i,/^(?:scale\s+)/i,/^(?:\d+)/i,/^(?:\s+width\b)/i,/^(?:state\s+)/i,/^(?:.*<<fork>>)/i,/^(?:.*<<join>>)/i,/^(?:.*<<choice>>)/i,/^(?:.*\[\[fork\]\])/i,/^(?:.*\[\[join\]\])/i,/^(?:.*\[\[choice\]\])/i,/^(?:.*direction\s+TB[^\n]*)/i,/^(?:.*direction\s+BT[^\n]*)/i,/^(?:.*direction\s+RL[^\n]*)/i,/^(?:.*direction\s+LR[^\n]*)/i,/^(?:["])/i,/^(?:\s*as\s+)/i,/^(?:[^\n\{]*)/i,/^(?:["])/i,/^(?:[^"]*)/i,/^(?:\w+\s+\w+.*?\{)/i,/^(?:[^\n\s\{]+)/i,/^(?:\n)/i,/^(?:\{)/i,/^(?:\})/i,/^(?:[\n])/i,/^(?:note\s+)/i,/^(?:left of\b)/i,/^(?:right of\b)/i,/^(?:")/i,/^(?:\s*as\s*)/i,/^(?:["])/i,/^(?:[^"]*)/i,/^(?:[^\n]*)/i,/^(?:\s*[^:\n\s\-]+)/i,/^(?:\s*:[^:\n;]+)/i,/^(?:[\s\S]*?\n\s*end note\b)/i,/^(?:stateDiagram\s+)/i,/^(?:stateDiagram-v2\s+)/i,/^(?:hide empty description\b)/i,/^(?:\[\*\])/i,/^(?:[^:\n\s\-\{]+)/i,/^(?:\s*:(?:[^:\n;]|:[^:\n;])+)/i,/^(?:-->)/i,/^(?:--)/i,/^(?::::)/i,/^(?:$)/i,/^(?:.)/i],conditions:{LINE:{rules:[10,11,12],inclusive:!1},struct:{rules:[10,11,12,23,27,30,36,43,44,45,46,56,57,58,72,73,74,75,76,77],inclusive:!1},FLOATING_NOTE_ID:{rules:[65],inclusive:!1},FLOATING_NOTE:{rules:[62,63,64],inclusive:!1},NOTE_TEXT:{rules:[67,68],inclusive:!1},NOTE_ID:{rules:[66],inclusive:!1},NOTE:{rules:[59,60,61],inclusive:!1},STYLEDEF_STYLEOPTS:{rules:[],inclusive:!1},STYLEDEF_STYLES:{rules:[32],inclusive:!1},STYLE_IDS:{rules:[],inclusive:!1},STYLE:{rules:[31],inclusive:!1},CLASS_STYLE:{rules:[29],inclusive:!1},CLASS:{rules:[28],inclusive:!1},CLASSDEFID:{rules:[26],inclusive:!1},CLASSDEF:{rules:[24,25],inclusive:!1},acc_descr_multiline:{rules:[21,22],inclusive:!1},acc_descr:{rules:[19],inclusive:!1},acc_title:{rules:[17],inclusive:!1},SCALE:{rules:[14,15,34,35],inclusive:!1},ALIAS:{rules:[],inclusive:!1},STATE_ID:{rules:[49],inclusive:!1},STATE_STRING:{rules:[50,51],inclusive:!1},FORK_STATE:{rules:[],inclusive:!1},STATE:{rules:[10,11,12,37,38,39,40,41,42,47,48,52,53,54,55],inclusive:!1},ID:{rules:[10,11,12],inclusive:!1},INITIAL:{rules:[0,1,2,3,4,5,6,7,8,9,11,12,13,16,18,20,23,27,30,33,36,55,58,69,70,71,72,73,74,75,77,78,79],inclusive:!0}}}})();function dt(){this.yy={}}return o(dt,`Parser`),dt.prototype=kt,kt.Parser=dt,new dt})();Lt.parser=Lt;var De=Lt;var Ce=`TB`;var oe=`TB`;var ee=`dir`;var q=`state`;var J=`root`;var wt=`relation`;var Ae=`classDef`;var xe=`style`;var Le=`applyClass`;var st=`default`;var le=`divider`;var ce=`fill:none`;var he=`fill: #333`;var de=`c`;var ue=`markdown`;var fe=`normal`;var At=`rect`;var xt=`rectWithTitle`;var we=`stateStart`;var Ie=`stateEnd`;var It=`divider`;var se=`roundedWithTitle`;var Ne=`note`;var Oe=`noteGroup`;var it=`statediagram`;var $e=`${it}-state`;var pe=`transition`;var Fe=`note`;var Be=`${pe} note-edge`;var Ge=`${it}-${Fe}`;var Ve=`${it}-cluster`;var We=`${it}-cluster-alt`;var Se=`parent`;var ge=`note`;var je=`state`;var Nt=`----`;var Ue=`${Nt}${ge}`;var re=`${Nt}${Se}`;var mt=/* @__PURE__ */ new Map;var rt=/* @__PURE__ */ new Map;var j=0;var ye=0;var Z=/* @__PURE__ */ new Map;var He=o((t,e,n,s)=>{if(t===It&&n?.id!==void 0&&Z.has(n.id)){let p=Z.get(n.id);return Z.set(e,p),p}let h=ye++,c=s?void 0:h;return Z.set(e,c),c},`colorSlotFor`);function bt(t=``,e=0,n=``,s=Nt){return`${je}-${t}${n!==null&&n.length>0?`${s}${n}`:``}-${e}`}o(bt,`stateDomId`);var ze=o((t,e,n,s,h,c,p,S)=>{N.trace(`items`,e),e.forEach(a=>{switch(a.stmt){case q:et(t,a,n,s,h,c,p,S);break;case st:et(t,a,n,s,h,c,p,S);break;case wt:{et(t,a.state1,n,s,h,c,p,S),et(t,a.state2,n,s,h,c,p,S);let m=p===`neo`,b={id:`edge`+j,start:a.state1.id,end:a.state2.id,arrowhead:`normal`,arrowTypeEnd:m?`arrow_barb_neo`:`arrow_barb`,style:ce,labelStyle:``,label:Xn.sanitizeText(a.description??``,xo()),arrowheadStyle:he,labelpos:de,labelType:ue,thickness:fe,classes:pe,look:p};h.push(b),j++}}})},`setupDoc`);var ie=o((t,e=oe)=>{let n=e;if(t.doc)for(let s of t.doc)s.stmt===`dir`&&(n=s.value);return n},`getDir`);function tt(t,e,n){if(!e.id||e.id===`</join></fork>`||e.id===`</choice>`)return;e.cssClasses&&(Array.isArray(e.cssCompiledStyles)||(e.cssCompiledStyles=[]),e.cssClasses.split(` `).forEach(h=>{let c=n.get(h);c&&(e.cssCompiledStyles=[...e.cssCompiledStyles??[],...c.styles])}));let s=rt.get(e.id);s?Object.assign(s,e):(rt.set(e.id,e),t.push(e))}o(tt,`insertOrUpdateNode`);function me(t){return t?.classes?.join(` `)??``}o(me,`getClassesFromDbInfo`);function be(t){return t?.styles??[]}o(be,`getStylesFromDbInfo`);var et=o((t,e,n,s,h,c,p,S)=>{let a=e.id,m=n.get(a),b=me(m),x=be(m),L=xo(),O=b.trim()!==``||x.length>0;if(N.info(`dataFetcher parsedItem`,e,m,x),a!==`root`){let D=At;e.start===!0?D=we:e.start===!1&&(D=Ie),e.type!==st&&(D=e.type),mt.get(a)||mt.set(a,{id:a,shape:D,description:Xn.sanitizeText(a,L),cssClasses:`${b} ${$e}`,cssStyles:x});let f=mt.get(a);e.description&&(Array.isArray(f.description)?(f.shape=xt,f.description.push(e.description)):f.description?.length&&f.description.length>0?(f.shape=xt,f.description===a?f.description=[e.description]:f.description=[f.description,e.description]):(f.shape=At,f.description=e.description),f.description=Xn.sanitizeTextOrArray(f.description,L)),f.description?.length===1&&f.shape===xt&&(f.type===`group`?f.shape=se:f.shape=At),!f.type&&e.doc&&(N.info(`Setting cluster for XCX`,a,ie(e)),f.type=`group`,f.isGroup=!0,f.dir=ie(e),f.shape=e.type===le?It:se,f.colorIndex=He(f.shape,a,t,O),f.cssClasses=`${f.cssClasses} ${Ve} ${c?We:``}`);let w={labelStyle:``,shape:f.shape,label:f.description,cssClasses:f.cssClasses,cssCompiledStyles:[],cssStyles:f.cssStyles,id:a,dir:f.dir,domId:bt(a,j),type:f.type,isGroup:f.type===`group`,colorIndex:f.colorIndex,padding:8,rx:10,ry:10,look:p,labelType:`markdown`};if(w.shape===It&&(w.label=``),t&&t.id!==`root`&&!d(a,t.id,E=>rt.get(E)?.parentId)&&(N.trace(`Setting node `,a,` to be child of its parent `,t.id),w.parentId=t.id),w.centerLabel=!0,e.note){let E={labelStyle:``,shape:Ne,label:e.note.text,labelType:`markdown`,cssClasses:Ge,cssStyles:[],cssCompiledStyles:[],id:a+Ue+`-`+j,domId:bt(a,j,ge),type:`node`,isGroup:!1,padding:L.flowchart?.padding,look:p,position:e.note.position},F=a+re,I={labelStyle:``,shape:Oe,label:e.note.text,cssClasses:f.cssClasses,cssStyles:[],id:a+re,domId:bt(a,j,Se),type:`group`,isGroup:!0,padding:16,look:p,position:e.note.position};j++,I.id=F,tt(s,I,S),d(E.id,F,V=>rt.get(V)?.parentId)||(E.parentId=F),tt(s,E,S),tt(s,w,S);let P=a,v=E.id;e.note.position===`left of`&&(P=E.id,v=a),h.push({id:P+`-`+v,start:P,end:v,arrowhead:`none`,arrowTypeEnd:``,style:ce,labelStyle:``,classes:Be,pattern:`dashed`,arrowheadStyle:he,labelpos:de,labelType:ue,thickness:fe,look:p})}else tt(s,w,S)}e.doc&&(N.trace(`Adding nodes children `),ze(e,e.doc,n,s,h,!c,p,S))},`dataFetcher`);var Ke=o(()=>{mt.clear(),rt.clear(),j=0,ye=0,Z.clear()},`reset`);var ke=o((t,e=oe)=>{if(!t.doc)return e;let n=e;for(let s of t.doc)s.stmt===`dir`&&(n=s.value);return n},`getDir`);var qe={getClasses:o(function(t,e){return e.db.getClasses()},`getClasses`),draw:o(async function(t,e,n,s){N.info(`REF0:`),N.info(`Drawing state diagram (v2)`,e);let{securityLevel:h,state:c,layout:p}=xo();s.db.extract(s.db.getRootDocV2());let S=s.db.getData(),a=g(e,h);S.type=s.type,S.layoutAlgorithm=M(p),S.nodeSpacing=c?.nodeSpacing||50,S.rankSpacing=c?.rankSpacing||50,xo().look===`neo`?S.markers=[`barbNeo`]:S.markers=[`barb`],S.diagramId=e,await x(S,a);let b=8;try{(typeof s.db.getLinks==`function`?s.db.getLinks():/* @__PURE__ */ new Map).forEach((L,O)=>{let D=typeof O==`string`?O:typeof O?.id==`string`?O.id:``,f=S.nodes.find(v=>v.id===D);if(!D){N.warn(`⚠️ Invalid or missing stateId from key:`,JSON.stringify(O));return}let w=a.node()?.querySelectorAll(`g.node, g.rough-node`),E;if(w?.forEach(v=>{let V=v.textContent?.trim();(v.id===f?.domId||V===D)&&(E=v)}),!E){N.warn(`⚠️ Could not find node matching text:`,D);return}let F=E.parentNode;if(!F){N.warn(`⚠️ Node has no parent, cannot wrap:`,D);return}let I=document.createElementNS(`http://www.w3.org/2000/svg`,`a`),P=L.url.replace(/^"+|"+$/g,``);if(I.setAttributeNS(`http://www.w3.org/1999/xlink`,`xlink:href`,P),I.setAttribute(`target`,`_blank`),L.tooltip){let v=L.tooltip.replace(/^"+|"+$/g,``);I.setAttribute(`title`,v),E.setAttribute(`title`,v)}F.replaceChild(I,E),I.appendChild(E),N.info(`🔗 Wrapped node in <a> tag for:`,D,L.url)})}catch(x){N.error(`❌ Error injecting clickable links:`,x)}co.insertTitle(a,`statediagramTitleText`,c?.titleTopMargin??25,s.db.getDiagramTitle()),l(a,b,it,c?.useMaxWidth??!0)},`draw`),getDir:ke};var A={START_NODE:`[*]`,START_TYPE:`start`,END_NODE:`[*]`,END_TYPE:`end`,COLOR_KEYWORD:`color`,FILL_KEYWORD:`fill`,BG_FILL:`bgFill`,STYLECLASS_SEP:`,`};var ae=o(()=>/* @__PURE__ */ new Map,`newClassesList`);var ne=o(()=>({relations:[],states:/* @__PURE__ */ new Map,documents:{}}),`newDoc`);var yt=o(t=>JSON.parse(JSON.stringify(t)),`clone`);var Qe=class{constructor(t){this.version=t,this.nodes=[],this.edges=[],this.rootDoc=[],this.classes=ae(),this.documents={root:ne()},this.currentDocument=this.documents.root,this.startEndCount=0,this.dividerCnt=0,this.links=/* @__PURE__ */ new Map,this.funs=[],this.getAccTitle=Wl,this.setAccTitle=zl,this.getAccDescription=Rl,this.setAccDescription=Pl,this.setDiagramTitle=Nl,this.getDiagramTitle=Hl,this.clear(),this.setRootDoc=this.setRootDoc.bind(this),this.getDividerId=this.getDividerId.bind(this),this.setDirection=this.setDirection.bind(this),this.trimColon=this.trimColon.bind(this),this.bindFunctions=this.bindFunctions.bind(this)}static{o(this,`StateDB`)}static{this.relationType={AGGREGATION:0,EXTENSION:1,COMPOSITION:2,DEPENDENCY:3}}extract(t){this.clear(!0);for(let s of Array.isArray(t)?t:t.doc)switch(s.stmt){case q:this.addState(s.id.trim(),s.type,s.doc,s.description,s.note);break;case wt:this.addRelation(s.state1,s.state2,s.description);break;case Ae:this.addStyleClass(s.id.trim(),s.classes);break;case xe:this.handleStyleDef(s);break;case Le:this.setCssClass(s.id.trim(),s.styleClass);break;case`click`:this.addLink(s.id,s.url,s.tooltip)}let e=this.getStates(),n=xo();Ke(),et(void 0,this.getRootDocV2(),e,this.nodes,this.edges,!0,n.look,this.classes);for(let s of this.nodes)if(Array.isArray(s.label)){if(s.description=s.label.slice(1),s.isGroup&&s.description.length>0)throw new Error(`Group nodes can only have label. Remove the additional description for node [${s.id}]`);s.label=s.label[0]}}handleStyleDef(t){let e=t.id.trim().split(`,`),n=t.styleClass.split(`,`);for(let s of e){let h=this.getState(s);if(!h){let c=s.trim();this.addState(c),h=this.getState(c)}h&&(h.styles=n.map(c=>c.replace(/;/g,``)?.trim()))}}setRootDoc(t){N.info(`Setting root doc`,t),this.rootDoc=t,this.version===1?this.extract(t):this.extract(this.getRootDocV2())}docTranslator(t,e,n){if(e.stmt===wt){this.docTranslator(t,e.state1,!0),this.docTranslator(t,e.state2,!1);return}if(e.stmt===q&&(e.id===A.START_NODE?(e.id=t.id+(n?`_start`:`_end`),e.start=n):e.id=e.id.trim()),e.stmt!==J&&e.stmt!==q||!e.doc)return;let s=[],h=[];for(let c of e.doc)if(c.type===le){let p=yt(c);p.doc=yt(h),s.push(p),h=[]}else h.push(c);if(s.length>0&&h.length>0){let c={stmt:q,id:Pt(),type:`divider`,doc:yt(h)};s.push(yt(c)),e.doc=s}e.doc.forEach(c=>this.docTranslator(e,c,!0))}getRootDocV2(){return this.docTranslator({id:J,stmt:J},{id:J,stmt:J,doc:this.rootDoc},!0),{id:J,doc:this.rootDoc}}addState(t,e=st,n=void 0,s=void 0,h=void 0,c=void 0,p=void 0,S=void 0){let a=t?.trim();if(!this.currentDocument.states.has(a))N.info(`Adding state `,a,s),this.currentDocument.states.set(a,{stmt:q,id:a,descriptions:[],type:e,doc:n,note:h,classes:[],styles:[],textStyles:[]});else{let m=this.currentDocument.states.get(a);if(!m)throw new Error(`State not found: ${a}`);m.doc||(m.doc=n),m.type||(m.type=e)}if(s&&(N.info(`Setting state description`,a,s),(Array.isArray(s)?s:[s]).forEach(b=>this.addDescription(a,b.trim()))),h){let m=this.currentDocument.states.get(a);if(!m)throw new Error(`State not found: ${a}`);m.note=h,m.note.text=Xn.sanitizeText(m.note.text,xo())}c&&(N.info(`Setting state classes`,a,c),(Array.isArray(c)?c:[c]).forEach(b=>this.setCssClass(a,b.trim()))),p&&(N.info(`Setting state styles`,a,p),(Array.isArray(p)?p:[p]).forEach(b=>this.setStyle(a,b.trim()))),S&&(N.info(`Setting state styles`,a,p),(Array.isArray(S)?S:[S]).forEach(b=>this.setTextStyle(a,b.trim())))}clear(t){this.nodes=[],this.edges=[],this.funs=[this.setupToolTips.bind(this)],this.documents={root:ne()},this.currentDocument=this.documents.root,this.startEndCount=0,this.classes=ae(),t||(this.links=/* @__PURE__ */ new Map,Dl())}getState(t){return this.currentDocument.states.get(t)}getStates(){return this.currentDocument.states}logDocuments(){N.info(`Documents = `,this.documents)}getRelations(){return this.currentDocument.relations}addLink(t,e,n){this.links.set(t,{url:e,tooltip:n}),N.warn(`Adding link`,t,e,n)}getLinks(){return this.links}startIdIfNeeded(t=``){return t===A.START_NODE?(this.startEndCount++,`${A.START_TYPE}${this.startEndCount}`):t}startTypeIfNeeded(t=``,e=st){return t===A.START_NODE?A.START_TYPE:e}endIdIfNeeded(t=``){return t===A.END_NODE?(this.startEndCount++,`${A.END_TYPE}${this.startEndCount}`):t}endTypeIfNeeded(t=``,e=st){return t===A.END_NODE?A.END_TYPE:e}addRelationObjs(t,e,n=``){let s=this.startIdIfNeeded(t.id.trim()),h=this.startTypeIfNeeded(t.id.trim(),t.type),c=this.startIdIfNeeded(e.id.trim()),p=this.startTypeIfNeeded(e.id.trim(),e.type);this.addState(s,h,t.doc,t.description,t.note,t.classes,t.styles,t.textStyles),this.addState(c,p,e.doc,e.description,e.note,e.classes,e.styles,e.textStyles),this.currentDocument.relations.push({id1:s,id2:c,relationTitle:Xn.sanitizeText(n,xo())})}addRelation(t,e,n){if(typeof t==`object`&&typeof e==`object`)this.addRelationObjs(t,e,n);else if(typeof t==`string`&&typeof e==`string`){let s=this.startIdIfNeeded(t.trim()),h=this.startTypeIfNeeded(t),c=this.endIdIfNeeded(e.trim()),p=this.endTypeIfNeeded(e);this.addState(s,h),this.addState(c,p),this.currentDocument.relations.push({id1:s,id2:c,relationTitle:n?Xn.sanitizeText(n,xo()):void 0})}}addDescription(t,e){let n=this.currentDocument.states.get(t),s=e.startsWith(`:`)?e.replace(`:`,``).trim():e;n?.descriptions?.push(Xn.sanitizeText(s,xo()))}cleanupLabel(t){return t.startsWith(`:`)?t.slice(2).trim():t.trim()}getDividerId(){return this.dividerCnt++,`divider-id-${this.dividerCnt}`}addStyleClass(t,e=``){this.classes.has(t)||this.classes.set(t,{id:t,styles:[],textStyles:[]});let n=this.classes.get(t);e&&n&&e.split(A.STYLECLASS_SEP).forEach(s=>{let h=s.replace(/([^;]*);/,`$1`).trim();if(RegExp(A.COLOR_KEYWORD).exec(s)){let p=h.replace(A.FILL_KEYWORD,A.BG_FILL).replace(A.COLOR_KEYWORD,A.FILL_KEYWORD);n.textStyles.push(p)}n.styles.push(h)})}getClasses(){return this.classes}setupToolTips(t){let e=R();le$1(t).select(`svg`).selectAll(`g.node, g.rough-node`).on(`mouseover`,h=>{let c=le$1(h.currentTarget),p=c.attr(`title`);if(p===null)return;let S=h.currentTarget?.getBoundingClientRect();e.transition().duration(200).style(`opacity`,`.9`),e.style(`left`,window.scrollX+S.left+(S.right-S.left)/2+`px`).style(`top`,window.scrollY+S.bottom+`px`),e.html(Gt.sanitize(p)),c.classed(`hover`,!0)}).on(`mouseout`,h=>{e.transition().duration(500).style(`opacity`,0),le$1(h.currentTarget).classed(`hover`,!1)})}setCssClass(t,e){t.split(`,`).forEach(n=>{let s=this.getState(n);if(!s){let h=n.trim();this.addState(h),s=this.getState(h)}s?.classes?.push(e)})}setStyle(t,e){this.getState(t)?.styles?.push(e)}setTextStyle(t,e){this.getState(t)?.textStyles?.push(e)}bindFunctions(t){this.funs.forEach(e=>{e(t)})}getDirectionStatement(){return this.rootDoc.find(t=>t.stmt===ee)}getDirection(){return this.getDirectionStatement()?.value??Ce}setDirection(t){let e=this.getDirectionStatement();e?e.value=t:this.rootDoc.unshift({stmt:ee,value:t})}trimColon(t){return t.startsWith(`:`)?t.slice(1).trim():t.trim()}getData(){let t=xo();for(let e of this.nodes)e.wrappingWidth??=t.state?.wrappingWidth,e.isGroup||(e.minWidth??=t.state?.minNodeWidth);return{nodes:this.nodes,edges:this.edges,other:{},config:t,direction:ke(this.getRootDocV2())}}getConfig(){return xo().state}};var Ze=o(t=>{let{theme:e,bkgColorArray:n,borderColorArray:s$1}=t;if(!O(e,s$1))return``;let h=_(t.look),c=a(n),p=``;for(let S=0;S<s(s$1);S++){let a=s$1[S],m=c?`fill: ${n[S%n.length]};`:``,b=`[data-look="${h}"][data-color-id="color-${S}"]`;p+=`

    /* The title strip: \`rect.outer\` spans the whole composite and \`rect.inner\` covers
       the body, so what stays visible of \`outer\` is the band behind the label. */
    ${b}.statediagram-cluster rect.outer {
      stroke: ${a};
      ${m}
    }

    ${b}.statediagram-cluster rect.inner {
      stroke: ${a};
    }

    /* Concurrency regions. Siblings of one composite share a slot, so a divided composite
       reads as one thing split into parts rather than as several composites. */
    ${b}.statediagram-cluster rect.divider {
      stroke: ${a};
      ${m}
    }

    /* handDrawn draws the same container as roughjs shapes rather than plain rects, so it
       needs its own rules. \`roundedWithTitle\` and \`divider\` name those groups \`outer\`,
       \`inner\` and \`divider\` to match the classic branch, which is what lets these
       discriminate -- a bare \`.statediagram-cluster path\` rule reached the body as well and
       tinted the whole composite, losing \`compositeBackground\` and diverging from what
       classic and neo do.

       roughjs emits two paths per shape and marks them: the filled shape carries
       \`stroke="none"\` and the sketched outline carries \`fill="none"\`. Splitting on that is
       what keeps \`fill\` off the outline -- a rough outline is open squiggles, not a closed
       region, so filling it produces smears -- and keeps \`stroke\` off the fill shape, which
       would otherwise gain an edge it was drawn without. */
    ${b}.statediagram-cluster .outer path[stroke='none'] {
      ${m}
    }

    ${b}.statediagram-cluster .outer path[fill='none'] {
      stroke: ${a};
    }

    /* No \`.inner\` rule on purpose. The body shape is left entirely alone under handDrawn,
       where a rect's \`inner\` counterpart cannot be recoloured safely: roughjs draws a
       hachure fill as *stroked* lines, so its fill paths carry \`fill="none"\` exactly like
       the outline and no selector separates them. An \`.inner\` stroke rule therefore
       repainted the hatching of every alt composite in the palette colour instead of
       leaving it on \`altBackground\`. The container still reads as palette-coloured: the
       \`outer\` shape spans the whole composite, so its outline already frames the body. */

    /* Regions split the same way, which is why \`divider\` fills solid rather than taking
       roughjs's default hachure -- see the note on that call. Hatched, both of its paths
       carried \`fill="none"\` and these two rules degenerated: the tint matched nothing and
       the border rule repainted the hatching. */
    ${b}.statediagram-cluster .divider path[stroke='none'] {
      ${m}
    }

    ${b}.statediagram-cluster .divider path[fill='none'] {
      stroke: ${a};
    }
    `}return p},`genColor`);var _s={parser:De,get db(){return new Qe(2)},renderer:qe,styles:o(t=>`
${Ze(t)}
defs [id$="-barbEnd"] {
    fill: ${t.transitionColor};
    stroke: ${t.transitionColor};
  }
g.stateGroup text {
  fill: ${t.nodeBorder};
  stroke: none;
  font-size: 10px;
}
g.stateGroup text {
  fill: ${t.textColor};
  stroke: none;
  font-size: 10px;

}
g.stateGroup .state-title {
  font-weight: bolder;
  fill: ${t.stateLabelColor};
}

g.stateGroup rect {
  fill: ${t.mainBkg};
  stroke: ${t.nodeBorder};
}

g.stateGroup line {
  stroke: ${t.lineColor};
  stroke-width: ${t.strokeWidth||1};
}

.transition {
  stroke: ${t.transitionColor};
  stroke-width: ${t.strokeWidth||1};
  fill: none;
}

.stateGroup .composit {
  fill: ${t.background};
  border-bottom: 1px
}

.stateGroup .alt-composit {
  fill: #e0e0e0;
  border-bottom: 1px
}

.state-note {
  stroke: ${t.noteBorderColor};
  fill: ${t.noteBkgColor};

  text {
    fill: ${t.noteTextColor};
    stroke: none;
    font-size: 10px;
  }
}

.stateLabel .box {
  stroke: none;
  stroke-width: 0;
  fill: ${t.mainBkg};
  opacity: 0.5;
}

.edgeLabel .label rect {
  fill: ${t.labelBackgroundColor};
  opacity: 0.5;
}
.edgeLabel {
  background-color: ${t.edgeLabelBackground};
  p {
    background-color: ${t.edgeLabelBackground};
  }
  rect {
    opacity: 0.5;
    background-color: ${t.edgeLabelBackground};
    fill: ${t.edgeLabelBackground};
  }
  text-align: center;
}
.edgeLabel .label text {
  fill: ${t.transitionLabelColor||t.tertiaryTextColor};
}
.label div .edgeLabel {
  color: ${t.transitionLabelColor||t.tertiaryTextColor};
}

.stateLabel text {
  fill: ${t.stateLabelColor};
  font-size: 10px;
  font-weight: bold;
}

.node circle.state-start {
  fill: ${t.specialStateColor};
  stroke: ${t.specialStateColor};
}

.node .fork-join {
  fill: ${t.specialStateColor};
  stroke: ${t.specialStateColor};
}

.node circle.state-end {
  fill: ${t.innerEndBackground};
  stroke: ${t.background};
  stroke-width: 1.5
}
.end-state-inner {
  fill: ${t.compositeBackground||t.background};
  // stroke: ${t.background};
  stroke-width: 1.5
}

.node rect {
  fill: ${t.stateBkg||t.mainBkg};
  stroke: ${t.stateBorder||t.nodeBorder};
  stroke-width: ${t.strokeWidth||1}px;
}
.node polygon {
  fill: ${t.mainBkg};
  stroke: ${t.stateBorder||t.nodeBorder};;
  stroke-width: ${t.strokeWidth||1}px;
}
[id$="-barbEnd"] {
  fill: ${t.lineColor};
}

.statediagram-cluster rect {
  fill: ${t.compositeTitleBackground};
  stroke: ${t.stateBorder||t.nodeBorder};
  stroke-width: ${t.strokeWidth||1}px;
}

.cluster-label, .nodeLabel {
  color: ${t.stateLabelColor};
  // line-height: 1;
}

.statediagram-cluster rect.outer {
  rx: 5px;
  ry: 5px;
}
.statediagram-state .divider {
  stroke: ${t.stateBorder||t.nodeBorder};
}

.statediagram-state .title-state {
  rx: 5px;
  ry: 5px;
}
.statediagram-cluster.statediagram-cluster .inner {
  fill: ${t.compositeBackground||t.background};
}
.statediagram-cluster.statediagram-cluster-alt .inner {
  fill: ${t.altBackground?t.altBackground:`#efefef`};
}

.statediagram-cluster .inner {
  rx:0;
  ry:0;
}

.statediagram-state rect.basic {
  rx: 5px;
  ry: 5px;
}
.statediagram-state rect.divider {
  stroke-dasharray: 10,10;
  fill: ${t.altBackground?t.altBackground:`#efefef`};
}

.note-edge {
  stroke-dasharray: 5;
}

.statediagram-note rect {
  fill: ${t.noteBkgColor};
  stroke: ${t.noteBorderColor};
  stroke-width: 1px;
  rx: 0;
  ry: 0;
}
.statediagram-note rect {
  fill: ${t.noteBkgColor};
  stroke: ${t.noteBorderColor};
  stroke-width: 1px;
  rx: 0;
  ry: 0;
}

.statediagram-note text {
  fill: ${t.noteTextColor};
}

.statediagram-note .nodeLabel {
  color: ${t.noteTextColor};
}
.statediagram .edgeLabel {
  color: red; // ${t.noteTextColor};
}

[id$="-dependencyStart"], [id$="-dependencyEnd"] {
  fill: ${t.lineColor};
  stroke: ${t.lineColor};
  stroke-width: ${t.strokeWidth||1};
}

.statediagramTitleText {
  text-anchor: middle;
  font-size: 18px;
  fill: ${t.textColor};
}

[data-look="neo"].statediagram-cluster rect {
  fill: ${t.mainBkg};
  stroke: ${t.useGradient?`url(`+t.svgId+`-gradient)`:t.stateBorder||t.nodeBorder};
  stroke-width: ${t.strokeWidth??1};
}
[data-look="neo"].statediagram-cluster rect.outer {
  rx: ${t.radius}px;
  ry: ${t.radius}px;
  filter: ${t.dropShadow?t.dropShadow.replace(`url(#drop-shadow)`,`url(${t.svgId}-drop-shadow)`):`none`}
}
`,`getStyles`),init:o(t=>{t.state||(t.state={}),t.state.arrowMarkerAbsolute=t.arrowMarkerAbsolute},`init`)};export{_s as diagram};
//# debugId=a8209597-7d77-50d7-ac63-ec312318b868
//# sourceMappingURL=chunk-DGjGiDPo.js.map