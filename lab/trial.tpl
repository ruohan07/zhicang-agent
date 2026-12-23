<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>知仓 · 匿名任务试用</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#18314e;font:15px/1.65 system-ui,"Microsoft YaHei",sans-serif;background:#f3f6fb}header{display:flex;align-items:center;gap:20px;padding:12px 24px;background:#142c48;color:white}header span{flex:1;color:#ccdef2;font-size:14px}main{padding:32px;margin:9vh auto;background:white;max-width:650px;border:1px solid #d7e2f0;border-radius:12px}p{margin:9px 0 16px}h1{font-size:23px;margin:0 0 14px}h2{font-size:18px}button,input,select,textarea{font:inherit;border-radius:6px;border:1px solid #b4c8dc;padding:7px 12px;background:white;color:#1e4672}button{cursor:pointer}button.major{background:#2055b6;color:white;border-color:#2055b6}button:disabled{opacity:.4;cursor:default}section{display:grid;grid-template-columns:minmax(260px,305px) 1fr;height:calc(100dvh - 64px)}aside{padding:12px 17px;overflow:auto;background:white;border-right:1px solid #dde5f0}iframe{width:100%;height:100%;border:none}label{display:block;margin:12px 0}textarea,select{width:100%;display:block;margin-top:5px}textarea{resize:vertical;min-height:80px}small{color:#58708b}#exit{font-size:13px;padding:5px 9px}[hidden]{display:none!important}@media(max-width:800px){section{display:flex;flex-direction:column;height:auto}aside{height:34vh;flex:none}iframe{height:65vh}main{margin:4vh 10px;padding:22px}}
</style>
<header><b>知仓　/　任务试用</b><span id="state">v1.2</span><button id="exit" hidden>退出并清空</button></header>
<main id="intro"><h1>试用说明</h1><p>请独立完成四项仓配复核任务。建议使用电脑。每项任务从一份新的模拟数据开始，可以记录完成结果，也可以写下遇到的困难。无法判断时可以直接停止该项任务。</p>
<p>页面只记录匿名编号、各题耗时、填写的文字和自报完成情况。不采集姓名、屏幕、按键或设备信息。仅在当前页面暂存，关闭即清除。请勿填写个人或公司信息。</p>
<p>结束后可下载记录，检查内容后自行决定是否交给邀请人。页面不会自动联网或回传数据。退出不影响任何权益。</p><label><input id="agree" type="checkbox"> 我了解以上说明，自愿参加</label><button class="major" id="begin" disabled>开始第一项任务</button></main>
<section id="tasks" hidden><aside><h2 id="label"></h2><p id="instruction"></p><small>请在右侧工作台操作。完成当前任务后填写以下记录。计时包含阅读和填写，离开页面期间也会计时。</small><form id="form">
<label>最初的判断<textarea id="first" maxlength="360" placeholder="可写不确定"></textarea></label>
<label>最终结论和依据<textarea id="last" maxlength="800" required placeholder="若未完成，请说明停在哪里"></textarea></label>
<label>完成情况<select id="status" required><option value="">请选择</option><option>独立完成</option><option>经提示完成</option><option>未完成</option></select></label>
<label>困难或建议（选填）<textarea id="remark" maxlength="500"></textarea></label><button id="next" class="major">提交并继续</button></form></aside><iframe id="desk" title="知仓工作台"></iframe></section>
<main hidden id="finish"><h1>试用记录已生成</h1><p>完成情况由参与者自报，最终判定由研究者另行核对。点击下方标题可检查文本，下载后由你决定是否分享。</p><details><summary>查看本次记录</summary><pre style="white-space:pre-wrap;word-break:break-all" id="preview"></pre></details><p><button class="major" id="download">下载匿名记录 JSON</button></p><small>刷新或关闭本页会清空内存中的记录。已下载的文件需自行管理。</small></main>
<script>
'use strict';
const qs=__TASKS__,source=__SOURCE__,get=id=>document.getElementById(id);
const data={version:"v1.2",id:"T"+Array.from(crypto.getRandomValues(new Uint8Array(6)),a=>a.toString(16).padStart(2,'0')).join(''),answers:[]};
let start=0,i=0;
get('agree').onchange=()=>get('begin').disabled=!get('agree').checked;
get('begin').onclick=()=>{if(!get('agree').checked)return;get('intro').hidden=true;get('exit').hidden=get('tasks').hidden=false;loadTask()};
get('exit').onclick=()=>{if(confirm('清空本页暂存记录并重新开始？'))location.reload()};
function loadTask(){
 const [title,body]=qs[i];get('label').textContent=title;get('instruction').textContent=body;get('state').textContent=(i+1)+' / '+qs.length;
 get('form').reset();get('next').disabled=true;get('next').textContent=i===3?'查看并导出':'提交并继续';get('label').parentElement.scrollTop=0;
 get('desk').onload=()=>{start=performance.now();get('next').disabled=false};get('desk').srcdoc=source;
}
get('form').onsubmit=e=>{
 e.preventDefault();if(!get('last').value.trim()||get('next').disabled)return;get('next').disabled=true;
 data.answers.push({task:"ABCD"[i],elapsedSeconds:Math.round((performance.now()-start)/1000),...Object.fromEntries(['first','last','status','remark'].map(k=>[k,get(k).value.trim()]))});i++;
 if(i<qs.length){loadTask();return}
 get('tasks').hidden=true;get('desk').srcdoc='';get('finish').hidden=false;get('preview').textContent=JSON.stringify(data,null,2);get('state').textContent='任务结束';
};
get('download').onclick=()=>{const a=document.createElement('a');a.download='知仓_'+data.id+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
</script></html>
