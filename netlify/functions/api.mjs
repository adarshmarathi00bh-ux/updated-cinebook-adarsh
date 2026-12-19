import {getStore} from "@netlify/blobs";
import {scryptSync,randomBytes,createHmac} from "node:crypto";
export const config={path:"/api"};
const sign=v=>createHmac("sha256",process.env.SECRET).update(v).digest("hex");
const token=u=>{const v=u+"."+(Date.now()+7*864e5);return v+"."+sign(v)};
const who=t=>{const [u,exp,sig]=String(t).split(".");return sig===sign(u+"."+exp)&&+exp>Date.now()?u:null};
const price=s=>"AB".includes(s[0])?120:"CD".includes(s[0])?180:250;
const fail=(m,c=400)=>Response.json({error:m},{status:c});
export default async req=>{
if(!process.env.SECRET||!process.env.ADMIN_PASSWORD)return fail("Set SECRET and ADMIN_PASSWORD in Netlify",500);
const db=getStore({name:"cinebook",consistency:"strong"});
const b=await req.json(),get=k=>db.get(k,{type:"json"});
const all=async p=>(await Promise.all((await db.list({prefix:p})).blobs.map(x=>get(x.key)))).filter(Boolean);
const seatKey=(show,s)=>`seat/${encodeURIComponent(show)}/${s}`;
if(b.action==="movies")return Response.json(await all("movie/"));
if(b.action==="seats")return Response.json((await db.list({prefix:seatKey(b.show,"")})).blobs.map(x=>x.key.split("/").pop()));
if(b.action==="login"){
 if(!/^\d{10}$/.test(b.phone)||String(b.password).length<6)return fail("10-digit mobile and 6+ character password needed");
 const salt=randomBytes(16).toString("hex"),hash=s=>scryptSync(b.password,s,32).toString("hex");
 await db.setJSON("user/"+b.phone,{salt,hash:hash(salt)},{onlyIfNew:true});
 const u=await get("user/"+b.phone);
 return hash(u.salt)===u.hash?Response.json({token:token(b.phone)}):fail("Wrong password",401);
}
if(b.action.startsWith("admin")){
 if(b.password!==process.env.ADMIN_PASSWORD)return fail("Wrong admin password",401);
 if(b.action==="adminAdd"){
  const times=String(b.times).split(",").map(x=>x.trim()).sort();
  if(!b.name?.trim()||!times.every(x=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x)))return fail("Enter a name and times like 10:00,18:30");
  const id=Date.now();await db.setJSON("movie/"+id,{name:b.name.replace(/[<>&"]/g,"").slice(0,60),lang:String(b.lang).replace(/[<>&"]/g,""),genre:b.genre,times});
 }
 if(b.action==="adminPaid"){const t=await get("ticket/"+b.id);if(t)await db.setJSON("ticket/"+b.id,{...t,paid:true})}
 return Response.json(await all("ticket/"));
}
const user=who(b.token);
if(!user)return fail("Please log in",401);
if(b.action==="mine")return Response.json((await all("ticket/")).filter(t=>t.phone===user).reverse());
if(b.action==="book"){
 const seats=[...new Set(b.seats)];
 if(!seats.length||seats.length>6||!seats.every(s=>/^[A-F][1-8]$/.test(s))||!/^\d{12}$/.test(b.utr)||!(b.start>Date.now()))return fail("Invalid booking");
 if(!(await db.setJSON("utr/"+b.utr,1,{onlyIfNew:true})).modified)return fail("This UTR was already used");
 const got=[];
 for(const s of seats){
  if(!(await db.setJSON(seatKey(b.show,s),1,{onlyIfNew:true})).modified){
   await Promise.all([...got.map(x=>db.delete(seatKey(b.show,x))),db.delete("utr/"+b.utr)]);return fail("Those seats are already booked",409)}
  got.push(s);
 }
 const t={id:"CB"+Date.now()+randomBytes(2).toString("hex"),phone:user,name:String(b.name).slice(0,40),movie:String(b.movie).replace(/[<>&"]/g,""),when:String(b.when).replace(/[<>&"]/g,""),show:b.show,start:b.start,seats,total:seats.reduce((a,s)=>a+price(s),0),utr:b.utr,paid:false};
 await db.setJSON("ticket/"+t.id,t);return Response.json(t);
}
if(b.action==="cancel"){
 const t=await get("ticket/"+b.id);
 if(!t||t.phone!==user||t.cancelled||t.start<=Date.now())return fail("This ticket cannot be cancelled");
 await db.setJSON("ticket/"+t.id,{...t,cancelled:true});
 await Promise.all(t.seats.map(s=>db.delete(seatKey(t.show,s))));return Response.json({ok:true});
}
return fail("Unknown action");
};
