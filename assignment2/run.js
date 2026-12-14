// Vanshika Kapoor | 075052 | Run in mongosh
(() => {
function prepare() {
  const raw = []
  const date = day => new Date(Date.UTC(2026,8,day)).toISOString().slice(0,10)
  let seed=75052
  function draw(n) {
    seed=seed*16807%2147483647
    return seed%n
  }
  const prices={Bun:30,Muffin:60,Loaf:80}
  for(let day=1;day<=30;day++){
    for(const product of Object.keys(prices)){
      const baked=30+draw(21)
      const demand=({Bun:42,Muffin:27,Loaf:35})[product]+draw(21)-10
      raw.push({key:date(day)+'/'+product,day:date(day),product,
        baked,sold:Math.min(baked,demand),price:prices[product]})
    }
  }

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
      flag(r.key!==r.day+'/'+r.product,'key')
      flag(!Object.hasOwn(prices,r.product),'category')
      flag(![r.baked,r.sold,r.price].every(Number.isInteger),'type')
      flag(!(r.baked>=30&&r.baked<=50&&r.sold>=0&&r.sold<=r.baked&&r.price===prices[r.product]),'range')
    }
    return issues
  }
  const before=audit(raw)
  const clean=[]
  for(const row of raw){
    const r=JSON.parse(JSON.stringify(row))

    if(Object.keys(audit([r])).length||clean.some(x=>x.key===r.key))continue
    clean.push(r)
  }
  const after=audit(clean)
  if(clean.length!==90||Object.keys(after).length)throw Error('Check data')
  return {raw,clean,before,after}
}
const { raw, clean, before, after} = prepare()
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

const c = insertOnce("bakery", clean.map(x=>({...x,_id:x.key})))
print(c.countDocuments({day:{$gte:"2026-09-01",$lt:"2026-10-01"}}))
const queries = {
  "surplus": [
    {
      "$match": {
        "day": {
          "$gte": "2026-09-01",
          "$lt": "2026-10-01"
        }
      }
    },
    {
      "$group": {
        "_id": "$product",
        "days": {
          "$sum": 1
        },
        "baked": {
          "$sum": "$baked"
        },
        "sold": {
          "$sum": "$sold"
        },
        "left": {
          "$sum": {
            "$subtract": [
              "$baked",
              "$sold"
            ]
          }
        }
      }
    },
    {
      "$set": {
        "leftPct": {
          "$round": [
            {
              "$multiply": [
                100,
                {
                  "$divide": [
                    "$left",
                    "$baked"
                  ]
                }
              ]
            },
            2
          ]
        }
      }
    },
    {
      "$sort": {
        "left": -1
      }
    }
  ],
  "availability": [
    {
      "$match": {
        "day": {
          "$gte": "2026-09-01",
          "$lt": "2026-10-01"
        }
      }
    },
    {
      "$group": {
        "_id": "$product",
        "days": {
          "$sum": 1
        },
        "empty": {
          "$sum": {
            "$cond": [
              {
                "$eq": [
                  "$sold",
                  "$baked"
                ]
              },
              1,
              0
            ]
          }
        }
      }
    },
    {
      "$match": {
        "days": {
          "$gte": 25
        }
      }
    },
    {
      "$set": {
        "emptyPct": {
          "$round": [
            {
              "$multiply": [
                100,
                {
                  "$divide": [
                    "$empty",
                    "$days"
                  ]
                }
              ]
            },
            2
          ]
        }
      }
    },
    {
      "$sort": {
        "emptyPct": -1
      }
    }
  ]
}
const output = c.aggregate([{$facet:queries}]).toArray()[0]
printjson(output)
for (const a of output.surplus) {
  const source=clean.filter(x=>x.product===a._id)
  const total=f=>source.reduce((s,x)=>s+f(x),0)
  const availability=output.availability.find(x=>x._id===a._id)
  if(source.length!==30 || total(x=>x.baked)!==a.baked || total(x=>x.sold)!==a.sold ||
     a.baked-a.sold!==a.left || total(x=>Number(x.baked===x.sold))!==availability.empty)
     throw Error("Mismatch for "+a._id)
}
print("Reconciled")
})()
