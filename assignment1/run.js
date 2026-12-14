// Vanshika Kapoor | 075052 | Run in mongosh
(() => {
function prepare() {
  const items = ['Camera','Tripod','Recorder'].map((kind,i)=>({_id:'E'+(i+1),kind}))
  const raw = []
  const date = day => new Date(Date.UTC(2026,8,day)).toISOString().slice(0,10)
  let seed=75052
  function draw(n) {
    seed=seed*16807%2147483647
    return seed%n
  }
  for(let day=1;day<=30;day++){
    for(const item of items){
      raw.push({key:'L'+(raw.length+1),day:date(day),equipment:item._id,
        slot:draw(2)?'AM':'PM',usage:{minutes:15+draw(106)}})
    }
  }
  raw[0].slot=' am '
  raw[1].usage.minutes='45'
  raw.push({...raw[2]},{...raw[3],key:'L91',equipment:'E9'},
    {...raw[4],key:'L92',usage:{minutes:-5}},
    {...raw[5],key:'L93',day:'2026-09-31'},
    {...raw[6],key:'L94',slot:null})
  function audit(rows){
    const seen=new Set(), issues={}
    for(const r of rows){
      function flag(test,name){
        if(test)(issues[name]??=[]).push(r.key)
      }
      flag(seen.has(r.key),'duplicate')
      seen.add(r.key)
      flag(Object.values(r).some(v=>v==null||v===''),'missing')
      flag(!/^2026-09-(0[1-9]|[12]\d|30)$/.test(r.day),'date')
      flag(!/^L[1-9]\d*$/.test(r.key),'key')
      flag(!items.some(e=>e._id===r.equipment),'orphan')
      flag(r.slot!=null&&!['AM','PM'].includes(r.slot),'category')
      flag(!Number.isInteger(r.usage.minutes),'type')
      flag(!(r.usage.minutes>=15&&r.usage.minutes<=120),'range')
    }
    return issues
  }
  const before=audit(raw)
  const clean=[]
  for(const row of raw){
    const r=JSON.parse(JSON.stringify(row))
    r.slot=r.slot?.trim().toUpperCase()??null
    if(/^\d+$/.test(r.usage.minutes))r.usage.minutes=Number(r.usage.minutes)
    if(Object.keys(audit([r])).length||clean.some(x=>x.key===r.key))continue
    clean.push(r)
  }
  const after=audit(clean)
  if(clean.length!==90||Object.keys(after).length)throw Error('Check data')
  return {items,raw,clean,before,after}
}
const {items, raw, clean, before, after} = prepare()
printjson({input:raw.length,before,output:clean.length,after})
const campus = db.getSiblingDB("bdma_vk075052")
function insertOnce(name, docs) {
  const c = campus.getCollection(name)
  if (!campus.getCollectionNames().includes(name)) campus.createCollection(name)
  if (!c.countDocuments({})) c.insertMany(docs)
  if (c.countDocuments({}) !== docs.length) throw Error("Unexpected size: "+name)
  for (const doc of docs) if (!c.findOne(doc)) throw Error("Data mismatch "+doc._id)
  return c
}
insertOnce("equipment", items)
const c = insertOnce("loans", clean.map(x=>({...x,_id:x.key})))
const filter = {slot:"AM","usage.minutes":{$gte:90}}
printjson(c.find(filter,{_id:0,key:1,equipment:1,usage:1}).sort({"usage.minutes":-1,key:1}).limit(3).toArray())
print(c.countDocuments(filter))
const queries = {
  "longAM": [
    {
      "$match": {
        "slot": "AM",
        "usage.minutes": {
          "$gte": 90
        }
      }
    },
    {
      "$sort": {
        "usage.minutes": -1,
        "key": 1
      }
    },
    {
      "$limit": 3
    },
    {
      "$project": {
        "_id": 0,
        "key": 1,
        "equipment": 1,
        "usage": 1
      }
    }
  ],
  "countAM": [
    {
      "$match": {
        "slot": "AM",
        "usage.minutes": {
          "$gte": 90
        }
      }
    },
    {
      "$count": "n"
    }
  ],
  "use": [
    {
      "$lookup": {
        "from": "equipment",
        "localField": "equipment",
        "foreignField": "_id",
        "as": "item"
      }
    },
    {
      "$unwind": "$item"
    },
    {
      "$group": {
        "_id": "$item.kind",
        "loans": {
          "$sum": 1
        },
        "minutes": {
          "$sum": "$usage.minutes"
        }
      }
    },
    {
      "$sort": {
        "minutes": -1
      }
    }
  ]
}
const output = c.aggregate([{$facet:queries}]).toArray()[0]
printjson(output)
if (output.use.reduce((s,x)=>s+x.loans,0)!==clean.length ||
    output.use.reduce((s,x)=>s+x.minutes,0)!==clean.reduce((s,x)=>s+x.usage.minutes,0)) throw Error("Join mismatch")
print("Reconciled")
})()
