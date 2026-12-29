// Learning records are per browser. No account, network or time pressure.
(() => {
  'use strict';
  // 带图题或错步诊断题可能题干相同而图/步骤不同，去重和错题匹配时把它们一并纳入题目指纹。
  const qkey=q=>q.prompt+(q.figure?'\n'+JSON.stringify(q.figure):'')+(q.steps?'\n'+q.steps.join('|'):'');
  function connect(record,save) {
    const data=record.voyage=Object.assign({
      coins:15, owned:['house','bud'], pet:'bud', petXP:0, placed:[],
      skills:{}, recent:{}, errors:[], mini:{}, rounds:0, independent:0,
      serial:Math.floor(Math.random()*100000), played:{}, trained:0, hints:0,
      fights:0, hits:0, guided:0, seen:[], practiceAt:{}
    },record.voyage);
    const gold=(n)=>{data.coins+=n;save();return n;};
    const spend=(id,cost)=>{
      if(data.owned.includes(id)||data.coins<cost)return false;
      data.owned.push(id);gold(-cost);return true;
    };
    function difficulty(c){
      const a=data.recent[c]||[];
      if(a.length<2)return 0;
      if(a.slice(-2).every(Boolean) && a.slice(-5).filter(Boolean).length>=3)return 2;
      if(!a.slice(-2).some(Boolean))return 0;
      return 1;
    }
    function create(c,s,skill,opts){
      const d=difficulty(c);
      const seq=c+'-'+s;
      const n=data.played[seq]||0;
      data.played[seq]=n+1;
      const seed=data.serial+n;
      let problem=GardenGenerator.generate(c,s,seed,d,skill,opts);
      // Keep the topic rotation intact when a small problem happens to repeat.
      const blocked=new Set([...data.seen,...data.errors.map(qkey)]);
      for(let i=1;i<=16&&blocked.has(qkey(problem));i++){
        problem=GardenGenerator.generate(c,s,seed+i*100003,d,problem.skill,opts);
      }
      data.seen=[...data.seen.slice(-19),qkey(problem)];
      save();
      return {...problem,generated:true,chapter:c,stage:s,difficulty:d};
    }
    function practice(c,s){
      if(c===9)return create(c,s);
      // Free practice visits all topics in the chosen semester. The adventure
      // and the Olympiad tiers keep their own stage-specific topics.
      const pool=[...new Set([0,1,2].flatMap(i=>GardenGenerator.topics(c,i)))];
      const cursor=data.practiceAt[c]||0;
      data.practiceAt[c]=cursor+1;
      const topic=pool[(data.serial+cursor)%pool.length];
      const stage=[s,(s+1)%3,(s+2)%3].find(i=>GardenGenerator.topics(c,i).includes(topic));
      return create(c,stage,topic);
    }
    function firstTry(q,c,s,ok,hinted){
      const independent=ok&&!hinted;
      const skill=q.skill||q.topic;
      const key=c+'-'+skill;
      const entry=data.skills[key] ||= {skill,c,n:0,ok:0,hint:0,independent:0};
      entry.n++;entry.ok+=+ok;entry.hint+=+hinted;entry.independent+=+independent;
      data.rounds++;data.independent+=+independent;data.hints+=+hinted;
      data.recent[c]=[...(data.recent[c]||[]),independent].slice(-5);
      const prev=data.errors.findIndex(x=>qkey(x)===qkey(q));
      if(prev>=0)data.errors.splice(prev,1);
      if(!ok || (hinted&&prev>=0)){
        data.errors.unshift({...q,chapter:c,stage:s});
        data.errors=data.errors.slice(0,40);
      }else if(independent && prev>=0)data.trained++;
      save();
    }
    function mini(kind,misses){
      const m=data.mini[kind] ||= {clears:0,perfect:0};
      m.clears++;m.perfect+=Number(!misses);data.petXP++;save();
    }
    function battle(hit,hint) {
      data.fights++;data.hits+=+hit;data.guided+=+hint;save();
    }
    return {data,gold,spend,difficulty,create,practice,firstTry,mini,battle};
  }
  window.GardenProgress={connect};
})();
