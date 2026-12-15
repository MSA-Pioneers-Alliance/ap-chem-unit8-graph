import {VERSION,concepts,conceptById} from './curriculum.mjs';
export const statusLabels={unknown:'未验证',review:'需复习',ready:'待再练',mastered:'已点亮'};
const uid=()=>globalThis.crypto?.randomUUID?.()||`e-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function newProfile(name='学生 01'){return {version:VERSION,id:uid(),name,events:[]};}
export function activeEvents(profile){
 const retracted=new Set(profile.events.filter(e=>e.type==='retract').map(e=>e.batch));
 return profile.events.filter(e=>e.type!=='retract'&&!retracted.has(e.batch));
}
export function conceptState(profile,id){
 let status='unknown',lastWrong=-1,lastStudy=-1,proof=null;
 const blocked=new Set(),events=activeEvents(profile).filter(e=>e.concepts?.includes(id));
 for(const [i,e] of events.entries()){
  if(e.type==='error'||(e.type==='attempt'&&!e.correct)){
   status='review';lastWrong=i;proof=e;if(e.questionId)blocked.add(e.questionId);
  }else if(e.type==='study'){
   lastStudy=i;if(status!=='mastered')status='ready';
  }else if(e.type==='attempt'&&e.correct){
   const fresh=!blocked.has(e.questionId);
   const learned=e.source==='exam'||lastWrong<0||lastStudy>lastWrong;
   if(fresh&&learned&&!e.assisted){status='mastered';proof=e;}
  }
 }
 return {id,status,proof,events,blocked:[...blocked]};
}
export function overview(profile){
 const nodes=concepts.map(c=>({...c,...conceptState(profile,c.id)}));
 const counts=Object.fromEntries(Object.keys(statusLabels).map(k=>[k,nodes.filter(n=>n.status===k).length]));
 return {nodes,counts,total:nodes.length,complete:counts.mastered===nodes.length};
}
function requireConcepts(ids){
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!conceptById[id]))throw Error('请选择有效且不重复的考点。');
}
export function appendEvents(profile,events,label){
 const batch=uid(),at=new Date().toISOString();
 for(const e of events)requireConcepts(e.concepts);
 return {...profile,events:[...profile.events,...events.map(e=>({...e,id:uid(),batch,at,label}))]};
}
export function recordStudy(profile,ids){return appendEvents(profile,[{type:'study',concepts:ids}],'完成复习');}
export function recordError(profile,{ids,question,answer}){
 if(!question?.trim())throw Error('请填写错题内容或题号。');
 return appendEvents(profile,[{type:'error',concepts:ids,question:question.trim().slice(0,6000),answer:String(answer||'').slice(0,3000),source:'self-report'}],'手动登记错题');
}
export function recordPractice(profile,q,choice,{assisted=false}={}){
 if(q.reviewStatus!=='reviewed')throw Error('这道题仍待复核，请换一道题。');
 if(!['A','B','C','D'].includes(choice))throw Error('请先选择 A、B、C 或 D。');
 if(activeEvents(profile).some(e=>e.type==='attempt'&&e.questionId===q.id))throw Error('这道题已有作答记录，请换一道新题验证。');
 return appendEvents(profile,[{type:'attempt',source:'practice',questionId:q.id,concepts:q.assesses,choice,correct:choice===q.answer,assisted:!!assisted}],`定向练习 · ${q.title}`);
}
export function recommendQuestions(profile,bank,target=null){
 const seen=new Set(activeEvents(profile).filter(e=>e.type==='attempt').map(e=>e.questionId));
 return bank.filter(q=>q.reviewStatus==='reviewed'&&!seen.has(q.id)&&(!target||q.assesses.includes(target)))
 .map(q=>({q,score:q.assesses.reduce((s,id)=>s+({review:4,ready:6,unknown:1,mastered:0}[conceptState(profile,id).status]),0)}))
 .filter(x=>target||x.score>0).sort((a,b)=>b.score-a.score||a.q.id.localeCompare(b.q.id)).map(x=>x.q);
}
export function parseNumbers(text){return [...new Set(String(text??'').trim().split(/[\s,，、;；]+/).filter(Boolean))];}
export function validateExam(exam,bank){
 if(!exam||typeof exam.id!=='string'||!exam.id.trim()||exam.id.length>100||typeof exam.title!=='string'||!exam.title.trim()||exam.title.length>120)throw Error('试卷需要有效的 ID 和名称。');
 if(exam.version!==VERSION)throw Error('试卷大纲版本不一致，请使用当前模板。');
 if(!Array.isArray(exam.items)||!exam.items.length||exam.items.length>100)throw Error('试卷需包含 1–100 个题目或小问。');
 const seen=new Set();
 for(const row of exam.items){
  if(typeof row.number!=='string'||!row.number.trim()||row.number.length>24||/[\s,，、;；]/.test(row.number)||seen.has(row.number))throw Error('题号不能为空、重复或包含分隔符。');
  seen.add(row.number);requireConcepts(row.concepts);
  if(typeof row.title!=='string'||!row.title.trim()||row.title.length>300)throw Error('每道题需要简短的题目说明。');
  if(row.bankId&&!bank.some(q=>q.id===row.bankId&&q.reviewStatus==='reviewed'))throw Error('试卷引用了未知或尚未复核的题库题目。');
 }
 return true;
}
export function examPreview(profile,exam,{wrong,skipped,confirmAll,details={}},bank){
 validateExam(exam,bank);
 if(activeEvents(profile).some(e=>e.examId===exam.id))throw Error('这份试卷已登记。需要更正时，先在学习记录中撤销原次登记。');
 const w=parseNumbers(wrong),s=parseNumbers(skipped),numbers=exam.items.map(r=>r.number);
 if([...w,...s].some(n=>!numbers.includes(n)))throw Error('有题号不在试卷映射里，请核对后再提交。');
 if(w.some(n=>s.includes(n)))throw Error('同一道题不能同时是错题和未作答。');
 const events=[];
 for(const row of exam.items){
  if(s.includes(row.number))continue;
  const failed=w.includes(row.number);
  if(!failed&&!confirmAll)continue;
  let ids=row.concepts;
  if(failed&&details[row.number]?.length){ids=details[row.number];requireConcepts(ids);if(ids.some(id=>!row.concepts.includes(id)))throw Error('错因考点必须来自该题的映射。');}
  events.push({type:'attempt',source:'exam',examId:exam.id,questionId:row.bankId||`${exam.id}:${row.number}`,questionNumber:row.number,question:row.title,concepts:[...ids],correct:!failed,assisted:false});
 }
 if(!events.length)throw Error('尚无可登记结果：请填写错题，或确认其余已完成题均正确。');
 return {events,wrong:w,skipped:s,correct:events.filter(e=>e.correct).length,untested:exam.items.length-events.length};
}
export function submitExam(profile,exam,values,bank){const p=examPreview(profile,exam,values,bank);return appendEvents(profile,p.events,`试卷 · ${exam.title}`);}
export function retractBatch(profile,batch){
 if(!activeEvents(profile).some(e=>e.batch===batch))throw Error('这条记录已撤销。');
 return {...profile,events:[...profile.events,{type:'retract',batch,id:uid(),at:new Date().toISOString(),label:'撤销记录'}]};
}
export function validateBackup(value,bank){
 if(!value||value.schema!=='apchem-graph-backup/1'||!Array.isArray(value.profiles)||value.profiles.length>100||!Array.isArray(value.exams))throw Error('不是有效的知识图谱备份文件。');
 const profileIds=new Set();
 for(const p of value.profiles){
  if(p.version!==VERSION||typeof p.id!=='string'||profileIds.has(p.id)||typeof p.name!=='string'||p.name.length>60||!Array.isArray(p.events)||p.events.length>20000)throw Error('学生记录格式或版本无效。');
  profileIds.add(p.id);const eventIds=new Set();
  for(const e of p.events){
   if(typeof e.id!=='string'||eventIds.has(e.id)||typeof e.batch!=='string'||!Number.isFinite(Date.parse(e.at))||!['attempt','study','error','retract'].includes(e.type))throw Error('学习记录格式无效。');
   eventIds.add(e.id);if(e.type!=='retract')requireConcepts(e.concepts);
   if(e.type==='attempt'){
    if(typeof e.correct!=='boolean'||typeof e.assisted!=='boolean'||!['practice','exam'].includes(e.source)||typeof e.questionId!=='string')throw Error('作答证据格式无效。');
    if(e.source==='practice'){
     const q=bank.find(q=>q.id===e.questionId);
     if(!q||q.reviewStatus!=='reviewed'||!['A','B','C','D'].includes(e.choice)||e.correct!==(e.choice===q.answer)||e.concepts.join('|')!==q.assesses.join('|'))throw Error('练习答案或考点与题库不一致。');
    }
   }
  }
 }
 for(const e of value.exams)validateExam(e,bank);
 return true;
}
