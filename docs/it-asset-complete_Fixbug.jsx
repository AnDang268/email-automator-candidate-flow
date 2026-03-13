import { useState, useRef, useEffect } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// MOCK DATA
// ═══════════════════════════════════════════════════════════════════════════
const INIT_EMPLOYEES = [
  { id:"EMP001", name:"Nguyễn Văn An",   dept:"Engineering", pos:"Senior Dev",     email:"an.nv@company.com",   av:"NV" },
  { id:"EMP002", name:"Trần Thị Bình",   dept:"Marketing",   pos:"Marketing Lead", email:"binh.tt@company.com", av:"TB" },
  { id:"EMP003", name:"Lê Minh Cường",   dept:"Sales",       pos:"Sales Manager",  email:"cuong.lm@company.com",av:"LC" },
  { id:"EMP004", name:"Phạm Thu Dung",   dept:"HR",          pos:"HR Specialist",  email:"dung.pt@company.com", av:"PD" },
  { id:"EMP005", name:"Hoàng Văn Em",    dept:"Finance",     pos:"Accountant",     email:"em.hv@company.com",   av:"HE" },
];
const INIT_ASSETS = [
  { id:"A001", name:'MacBook Pro 14"',  cat:"Laptop",     brand:"Apple",  model:"MBP14-M3",  serial:"C02ZK1ABMD6T", bought:"2024-03-15", price:52000000, status:"assigned",    emp:"EMP001", cond:"good",  warranty:"2027-03-15" },
  { id:"A002", name:'Dell Monitor 27"', cat:"Monitor",    brand:"Dell",   model:"U2722D",    serial:"CN-0XY123",    bought:"2024-03-15", price:12500000, status:"assigned",    emp:"EMP001", cond:"good",  warranty:"2027-03-15" },
  { id:"A003", name:"iPhone 15 Pro",    cat:"Mobile",     brand:"Apple",  model:"A2848",     serial:"F4GT8NX123",   bought:"2024-01-10", price:29000000, status:"assigned",    emp:"EMP002", cond:"good",  warranty:"2026-01-10" },
  { id:"A004", name:"ThinkPad X1 C11",  cat:"Laptop",     brand:"Lenovo", model:"X1C-Gen11", serial:"PF3A1234X",    bought:"2023-11-20", price:38000000, status:"available",   emp:null,     cond:"good",  warranty:"2026-11-20" },
  { id:"A005", name:"Magic Keyboard",   cat:"Peripheral", brand:"Apple",  model:"MK2C3LL/A", serial:"C3FG9ABCDEF",  bought:"2024-03-15", price:3200000,  status:"assigned",    emp:"EMP003", cond:"good",  warranty:"2025-03-15" },
  { id:"A006", name:"Cisco IP Phone",   cat:"Phone",      brand:"Cisco",  model:"CP-8861",   serial:"FCH2241G0BT",  bought:"2023-05-10", price:6500000,  status:"maintenance", emp:null,     cond:"fair",  warranty:"2026-05-10" },
  { id:"A007", name:"HP LaserJet Pro",  cat:"Printer",    brand:"HP",     model:"M404dn",    serial:"PHBR123456",   bought:"2022-08-01", price:8900000,  status:"available",   emp:null,     cond:"good",  warranty:"2025-08-01" },
  { id:"A008", name:"iPad Pro 12.9",    cat:"Tablet",     brand:"Apple",  model:"M2",        serial:"DLXK9B1234",   bought:"2023-09-15", price:26000000, status:"assigned",    emp:"EMP004", cond:"good",  warranty:"2026-09-15" },
];
const INIT_PURCHASE = [
  { id:"PR001", title:'Mua laptop team dev Q2/2025', items:[{name:'MacBook Pro 16"',qty:3,price:65000000}], status:"approved", date:"2025-02-10", total:195000000, note:"Cần gấp cho 3 dev mới onboard" },
  { id:"PR002", title:"Monitor ergonomic văn phòng", items:[{name:"LG 32UN880",qty:5,price:18000000}],       status:"pending",  date:"2025-03-01", total:90000000,  note:"Nâng cấp màn hình cũ team" },
  { id:"PR003", title:"Headset cho team CS",          items:[{name:"Jabra Evolve2 65",qty:10,price:5500000}], status:"draft",    date:"2025-03-08", total:55000000,  note:"" },
  { id:"PR004", title:"Webcam HD cho phòng họp",      items:[{name:"Logitech C920",qty:4,price:2800000}],    status:"approved", date:"2025-01-20", total:11200000,  note:"Phòng họp tầng 3 và 4" },
];
const INIT_CREDS = [
  { id:"CR001", cat:"server",   name:"Production Server #1",   desc:"Ubuntu 22.04 - App Server",     tags:["production","ubuntu","critical"], fields:[{id:"f1",type:"text",label:"IP / Host",value:"103.82.xx.xx",secret:false},{id:"f2",type:"text",label:"Port SSH",value:"22",secret:false},{id:"f3",type:"text",label:"Username",value:"ubuntu",secret:false},{id:"f4",type:"password",label:"Password",value:"Sup3rS3cur3!@#",secret:true}], linkedAsset:"A004", linkedEmp:null,   createdAt:"2024-01-10", updatedAt:"2025-02-20", by:"IT Admin", strength:92, expiry:"2026-01-10" },
  { id:"CR002", cat:"cloud",    name:"AWS Production Account",  desc:"Amazon Web Services - Main org", tags:["aws","cloud","production"],        fields:[{id:"f1",type:"text",label:"Account ID",value:"123456789012",secret:false},{id:"f2",type:"text",label:"Root Email",value:"aws-root@company.com",secret:false},{id:"f3",type:"password",label:"Root Password",value:"AwsR00t!2024#Secure",secret:true},{id:"f4",type:"text",label:"Access Key",value:"AKIAIOSFODNN7EXAMPLE",secret:false}], linkedAsset:null,   linkedEmp:null,   createdAt:"2023-05-15", updatedAt:"2025-01-05", by:"IT Admin", strength:88, expiry:null },
  { id:"CR003", cat:"device",   name:'MacBook Pro — Nguyễn An', desc:"MBP 14 M3 của EMP001",           tags:["macbook","personal"],              fields:[{id:"f1",type:"text",label:"Serial",value:"C02ZK1ABMD6T",secret:false},{id:"f2",type:"text",label:"macOS User",value:"anvn",secret:false},{id:"f3",type:"password",label:"Login Pass",value:"An@2024!mbp",secret:true},{id:"f4",type:"password",label:"FileVault Key",value:"AAAA-BBBB-CCCC-DD",secret:true}], linkedAsset:"A001", linkedEmp:"EMP001", createdAt:"2024-03-20", updatedAt:"2024-03-20", by:"IT Admin", strength:75, expiry:null },
  { id:"CR004", cat:"software", name:"Adobe Creative Cloud",    desc:"License team design - 5 seats",  tags:["adobe","design","license"],        fields:[{id:"f1",type:"text",label:"Admin Email",value:"adobe-admin@co.com",secret:false},{id:"f2",type:"password",label:"Password",value:"AdobeCC!2024Ent",secret:true},{id:"f3",type:"text",label:"License Key",value:"ADBE-XXXX-YYYY-ZZZZ",secret:false},{id:"f4",type:"text",label:"Seats",value:"5",secret:false}], linkedAsset:null,   linkedEmp:null,   createdAt:"2023-03-01", updatedAt:"2025-03-01", by:"IT Admin", strength:82, expiry:"2026-03-01" },
  { id:"CR005", cat:"network",  name:"Cisco Router — HQ",       desc:"Core router văn phòng chính",    tags:["cisco","network","critical"],      fields:[{id:"f1",type:"text",label:"IP Mgmt",value:"192.168.1.1",secret:false},{id:"f2",type:"text",label:"Username",value:"admin",secret:false},{id:"f3",type:"password",label:"Password",value:"C1sc0!Network2024",secret:true},{id:"f4",type:"password",label:"Enable Pass",value:"Enabl3!Secret",secret:true}], linkedAsset:null,   linkedEmp:null,   createdAt:"2023-08-10", updatedAt:"2024-11-15", by:"IT Admin", strength:90, expiry:null },
  { id:"CR006", cat:"social",   name:"Facebook Fanpage",         desc:"Trang fanpage chính thức",       tags:["facebook","social","marketing"],   fields:[{id:"f1",type:"text",label:"Page URL",value:"fb.com/companypage",secret:false},{id:"f2",type:"text",label:"Admin Email",value:"fb@company.com",secret:false},{id:"f3",type:"password",label:"Password",value:"Fb@Company2024!",secret:true},{id:"f4",type:"password",label:"2FA Backup",value:"JBSWY3DPEHPK3PXP",secret:true}], linkedAsset:null,   linkedEmp:"EMP002", createdAt:"2022-06-15", updatedAt:"2024-12-01", by:"IT Admin", strength:78, expiry:null },
  { id:"CR007", cat:"domain",   name:"company.com — GoDaddy",   desc:"Domain chính + hosting WP",      tags:["domain","godaddy","hosting"],      fields:[{id:"f1",type:"text",label:"Registrar",value:"GoDaddy",secret:false},{id:"f2",type:"text",label:"Account",value:"domain@company.com",secret:false},{id:"f3",type:"password",label:"Password",value:"GoDaddy!Domain2025",secret:true},{id:"f4",type:"password",label:"cPanel Pass",value:"cPan3l!Hosting#",secret:true}], linkedAsset:null,   linkedEmp:null,   createdAt:"2022-08-15", updatedAt:"2025-01-20", by:"IT Admin", strength:65, expiry:"2026-08-15" },
  { id:"CR008", cat:"other",    name:"Zoom Business Account",    desc:"Tài khoản Zoom công ty",         tags:["zoom","meeting"],                  fields:[{id:"f1",type:"text",label:"Email",value:"zoom@company.com",secret:false},{id:"f2",type:"password",label:"Password",value:"Zoom!Biz2024",secret:true},{id:"f3",type:"password",label:"Host Key",value:"123456",secret:true}], linkedAsset:null,   linkedEmp:null,   createdAt:"2023-01-05", updatedAt:"2023-01-05", by:"IT Admin", strength:55, expiry:null },
];

// ═══════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════
const CRED_CATS = [
  {id:"device",  label:"Thiết bị",       icon:"💻",color:"#4F8EF7"},
  {id:"server",  label:"Server/VPS",     icon:"🖥️",color:"#10B981"},
  {id:"software",label:"Phần mềm",       icon:"📦",color:"#F59E0B"},
  {id:"cloud",   label:"Cloud/SaaS",     icon:"☁️",color:"#6C63FF"},
  {id:"domain",  label:"Domain/Hosting", icon:"🌐",color:"#EF4444"},
  {id:"social",  label:"Tài sản số",     icon:"📱",color:"#EC4899"},
  {id:"network", label:"Hạ tầng mạng",   icon:"🔌",color:"#14B8A6"},
  {id:"other",   label:"Khác",           icon:"🗂️",color:"#8B5CF6"},
];
const CRED_TEMPLATES = {
  server:  [{type:"text",label:"IP / Host",secret:false,value:""},{type:"text",label:"Port",secret:false,value:"22"},{type:"text",label:"Username",secret:false,value:"root"},{type:"password",label:"Password",secret:true,value:""},{type:"textarea",label:"SSH Private Key",secret:true,value:""}],
  device:  [{type:"text",label:"Serial Number",secret:false,value:""},{type:"text",label:"Login User",secret:false,value:""},{type:"password",label:"Login Password",secret:true,value:""},{type:"password",label:"BIOS Password",secret:true,value:""}],
  cloud:   [{type:"text",label:"Account Email",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""},{type:"text",label:"Account ID",secret:false,value:""},{type:"text",label:"Access Key",secret:false,value:""},{type:"password",label:"Secret Key",secret:true,value:""}],
  software:[{type:"text",label:"Email / Username",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""},{type:"text",label:"License Key",secret:false,value:""},{type:"text",label:"Số seats",secret:false,value:""}],
  domain:  [{type:"text",label:"Registrar",secret:false,value:""},{type:"text",label:"Account Email",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""},{type:"password",label:"cPanel Password",secret:true,value:""}],
  social:  [{type:"url",label:"URL",secret:false,value:""},{type:"text",label:"Email / User",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""},{type:"password",label:"2FA Backup Code",secret:true,value:""}],
  network: [{type:"text",label:"IP Management",secret:false,value:"192.168.1.1"},{type:"text",label:"Username",secret:false,value:"admin"},{type:"password",label:"Password",secret:true,value:""},{type:"password",label:"Enable Secret",secret:true,value:""}],
  other:   [{type:"text",label:"Username",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""}],
};

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════
const fmtVND   = n => n ? new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND"}).format(n) : "—";
const fmtDate  = d => d ? new Date(d).toLocaleDateString("vi-VN") : "—";
const getCat   = id => CRED_CATS.find(c=>c.id===id)||CRED_CATS[7];
const getEmp   = (list,id) => list.find(e=>e.id===id);
const getAst   = (list,id) => list.find(a=>a.id===id);
const catIcon  = c => ({Laptop:"💻",Monitor:"🖥️",Mobile:"📱",Tablet:"📱",Peripheral:"⌨️",Phone:"☎️",Printer:"🖨️"}[c]||"📦");
const isSoon   = d => { if(!d) return false; const diff=(new Date(d)-new Date())/86400000; return diff>0&&diff<60; };
const isExp    = d => d && new Date(d)<new Date();
const sColor   = s => s>=85?"#10B981":s>=65?"#F59E0B":"#EF4444";
const sLabel   = s => s>=85?"Mạnh":s>=65?"Trung bình":"Yếu";
const calcStr  = p => { if(!p) return 0; let s=0; if(p.length>=8)s+=20; if(p.length>=12)s+=15; if(p.length>=16)s+=10; if(/[a-z]/.test(p))s+=10; if(/[A-Z]/.test(p))s+=15; if(/[0-9]/.test(p))s+=15; if(/[^a-zA-Z0-9]/.test(p))s+=15; return Math.min(s,100); };
const genPass  = (n=16) => { const c="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-="; return Array.from({length:n},()=>c[Math.floor(Math.random()*c.length)]).join(""); };

// ═══════════════════════════════════════════════════════════════════════════
// GLOBAL CSS
// ═══════════════════════════════════════════════════════════════════════════
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Syne:wght@700;800&family=JetBrains+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
:root{
  --bg:#080B12;--s1:#0D1119;--s2:#111622;--s3:#17202E;--s4:#1D2639;
  --b1:#1D2639;--b2:#273047;--b3:#34405A;
  --accent:#4F8EF7;--green:#10B981;--yellow:#F59E0B;--red:#EF4444;--pink:#EC4899;--teal:#14B8A6;--purple:#8B5CF6;
  --text:#E2E8F6;--text2:#8B97B5;--text3:#424E6A;
  --font:'Plus Jakarta Sans',sans-serif;--display:'Syne',sans-serif;--mono:'JetBrains Mono',monospace;
  --r:8px;--r2:12px;--shadow:0 8px 32px rgba(0,0,0,.5);
}
body{font-family:var(--font);background:var(--bg);color:var(--text);min-height:100vh;}
.app{display:flex;height:100vh;overflow:hidden;}

/* Sidebar */
.sb{width:216px;min-width:216px;background:var(--s1);border-right:1px solid var(--b1);display:flex;flex-direction:column;}
.sb-logo{padding:15px 14px 13px;border-bottom:1px solid var(--b1);display:flex;align-items:center;gap:9px;}
.sb-logo-ic{width:30px;height:30px;border-radius:7px;background:linear-gradient(135deg,var(--accent),#6C63FF);display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;}
.sb-logo-name{font-family:var(--display);font-size:12.5px;font-weight:800;letter-spacing:-.2px;}
.sb-logo-sub{font-size:9px;color:var(--text3);font-family:var(--mono);letter-spacing:.6px;}
.sb-nav{flex:1;padding:8px 6px;overflow-y:auto;}
.sb-sec{font-size:8.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:1px;padding:10px 8px 3px;}
.sb-item{width:100%;display:flex;align-items:center;gap:7px;padding:6px 9px;border-radius:6px;cursor:pointer;border:none;background:none;color:var(--text2);font-size:11.5px;font-weight:500;font-family:var(--font);transition:all .1s;margin-bottom:1px;text-align:left;}
.sb-item:hover{background:var(--s3);color:var(--text);}
.sb-item.active{background:rgba(79,142,247,.12);color:var(--accent);}
.sb-item .ic{font-size:13px;width:15px;text-align:center;flex-shrink:0;}
.sb-badge{margin-left:auto;background:var(--red);color:#fff;border-radius:10px;padding:1px 5px;font-size:8.5px;font-weight:700;}
.sb-foot{padding:9px 6px;border-top:1px solid var(--b1);}
.sb-user{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:6px;}
.sb-av{width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,var(--accent),#6C63FF);display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#fff;flex-shrink:0;}

/* Main */
.main{flex:1;display:flex;flex-direction:column;overflow:hidden;}
.topbar{height:48px;background:var(--s1);border-bottom:1px solid var(--b1);display:flex;align-items:center;padding:0 18px;gap:10px;flex-shrink:0;}
.tb-title{font-family:var(--display);font-size:13px;font-weight:800;}
.tb-sub{font-size:9.5px;color:var(--text3);margin-top:1px;}
.tb-right{margin-left:auto;display:flex;align-items:center;gap:6px;}
.content{flex:1;overflow-y:auto;padding:16px 18px;}

/* Buttons */
.btn{display:inline-flex;align-items:center;gap:4px;padding:6px 12px;border-radius:var(--r);font-size:11.5px;font-weight:600;cursor:pointer;border:none;font-family:var(--font);transition:all .1s;white-space:nowrap;}
.btn-primary{background:var(--accent);color:#fff;}.btn-primary:hover{background:#3a7ce8;}
.btn-primary:disabled{background:var(--b2);color:var(--text3);cursor:not-allowed;}
.btn-success{background:var(--green);color:#fff;}.btn-success:hover{background:#0da870;}
.btn-secondary{background:var(--s3);color:var(--text);border:1px solid var(--b2);}.btn-secondary:hover{background:var(--s4);}
.btn-danger{background:rgba(239,68,68,.1);color:var(--red);border:1px solid rgba(239,68,68,.2);}.btn-danger:hover{background:rgba(239,68,68,.18);}
.btn-ghost{background:transparent;color:var(--text2);}.btn-ghost:hover{background:var(--s3);color:var(--text);}
.btn-sm{padding:4px 9px;font-size:11px;border-radius:6px;}
.btn-xs{padding:2px 7px;font-size:10px;border-radius:5px;}

/* Cards */
.card{background:var(--s1);border:1px solid var(--b1);border-radius:var(--r2);}
.card-p{padding:16px 18px;}

/* Stats grid */
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin-bottom:14px;}
.stat{background:var(--s1);border:1px solid var(--b1);border-radius:var(--r2);padding:12px 14px;position:relative;overflow:hidden;}
.stat::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;}
.stat.blue::before{background:linear-gradient(90deg,var(--accent),#6C63FF);}
.stat.green::before{background:var(--green);}
.stat.yellow::before{background:var(--yellow);}
.stat.red::before{background:var(--red);}
.stat-num{font-family:var(--display);font-size:24px;font-weight:800;letter-spacing:-1px;margin:3px 0;}
.stat-label{font-size:9.5px;color:var(--text3);font-weight:500;}
.stat-icon{position:absolute;right:12px;top:12px;font-size:18px;opacity:.12;}

/* TABLE — main component */
.tbl-card{background:var(--s1);border:1px solid var(--b1);border-radius:var(--r2);overflow:hidden;}
.tbl-top{display:flex;align-items:center;gap:8px;padding:11px 14px;border-bottom:1px solid var(--b1);flex-wrap:wrap;}
.tbl-title{font-size:12.5px;font-weight:700;}
.tbl-count{font-size:10px;color:var(--text3);background:var(--s3);padding:1px 7px;border-radius:10px;font-family:var(--mono);}
.tbl-wrap{overflow-x:auto;}
table{width:100%;border-collapse:collapse;font-size:11.5px;}
th{text-align:left;padding:8px 12px;font-size:9px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.7px;border-bottom:1px solid var(--b1);white-space:nowrap;background:var(--s2);user-select:none;cursor:pointer;}
th:hover{color:var(--text2);}
th .sort-ic{opacity:.4;margin-left:2px;}
th.sorted .sort-ic{opacity:1;color:var(--accent);}
td{padding:10px 12px;border-bottom:1px solid var(--b1);vertical-align:middle;}
tr:last-child td{border-bottom:none;}
tr.data-row:hover td{background:rgba(255,255,255,.015);cursor:pointer;}
tr.data-row.expanded td{background:rgba(79,142,247,.04);border-bottom:none;}
tr.expand-row td{padding:0;border-bottom:1px solid var(--b1);}
.expand-inner{padding:14px 18px 18px;background:rgba(79,142,247,.025);border-top:1px solid var(--b1);}

/* Row expand chevron */
.row-chev{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:4px;transition:transform .2s,background .1s;color:var(--text3);font-size:10px;}
.row-chev.open{transform:rotate(90deg);color:var(--accent);}
tr.data-row:hover .row-chev{background:var(--s4);}

/* Badges */
.badge{display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:20px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;}
.badge .dot{width:4px;height:4px;border-radius:50%;background:currentColor;flex-shrink:0;}
.b-available{background:rgba(16,185,129,.1);color:var(--green);}
.b-assigned{background:rgba(79,142,247,.1);color:var(--accent);}
.b-maintenance{background:rgba(245,158,11,.1);color:var(--yellow);}
.b-retired{background:rgba(239,68,68,.1);color:var(--red);}
.b-pending{background:rgba(245,158,11,.1);color:var(--yellow);}
.b-approved{background:rgba(16,185,129,.1);color:var(--green);}
.b-draft{background:rgba(66,78,106,.2);color:var(--text3);}

/* Chips */
.emp-chip{display:inline-flex;align-items:center;gap:4px;background:var(--s3);border-radius:20px;padding:2px 8px 2px 3px;}
.emp-av{width:17px;height:17px;border-radius:50%;background:linear-gradient(135deg,var(--accent),#6C63FF);display:flex;align-items:center;justify-content:center;font-size:7px;font-weight:700;color:#fff;flex-shrink:0;}
.tag{padding:1px 5px;border-radius:4px;font-size:9px;font-weight:600;background:var(--s4);color:var(--text3);border:1px solid var(--b2);}
.cat-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:6px;font-size:10px;font-weight:600;}

/* Filters */
.fbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
.fchip{padding:4px 10px;border-radius:20px;font-size:10.5px;font-weight:600;cursor:pointer;border:1px solid var(--b1);background:none;color:var(--text3);transition:all .1s;font-family:var(--font);}
.fchip:hover{border-color:var(--b2);color:var(--text2);}
.fchip.on{background:var(--accent);border-color:var(--accent);color:#fff;}
.fchip.ol{border:1px solid var(--b2);}
.fchip.ol.on{border-color:var(--accent);color:var(--accent);background:rgba(79,142,247,.08);}

/* Search */
.search{display:flex;align-items:center;gap:6px;background:var(--s2);border:1px solid var(--b1);border-radius:var(--r);padding:5px 9px;min-width:180px;}
.search:focus-within{border-color:var(--b2);}
.search input{background:none;border:none;outline:none;color:var(--text);font-size:11.5px;font-family:var(--font);width:100%;}

/* Modal */
.ov{position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:300;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(6px);animation:fi .15s;}
@keyframes fi{from{opacity:0}to{opacity:1}}
.modal{background:var(--s1);border:1px solid var(--b2);border-radius:var(--r2);width:100%;max-height:92vh;overflow-y:auto;box-shadow:var(--shadow);animation:su .2s ease;}
@keyframes su{from{transform:translateY(14px);opacity:0}to{transform:translateY(0);opacity:1}}
.modal-sm{max-width:460px;}.modal-md{max-width:600px;}.modal-lg{max-width:800px;}
.mhd{display:flex;align-items:center;justify-content:space-between;padding:16px 20px 0;margin-bottom:14px;}
.mtitle{font-family:var(--display);font-size:14px;font-weight:800;}
.mbd{padding:0 20px 16px;}
.mft{padding:11px 20px;border-top:1px solid var(--b1);display:flex;align-items:center;justify-content:flex-end;gap:7px;}
.xbtn{width:24px;height:24px;border-radius:5px;background:var(--s3);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--text2);font-size:13px;}

/* Form */
.fg{margin-bottom:11px;}
.flbl{font-size:10px;font-weight:600;color:var(--text2);margin-bottom:4px;display:block;}
.flbl .req{color:var(--red);margin-left:2px;}
.fi,.fsl,.fta{width:100%;padding:7px 10px;background:var(--s2);border:1px solid var(--b2);border-radius:var(--r);color:var(--text);font-size:11.5px;font-family:var(--font);outline:none;transition:border .1s;}
.fi:focus,.fsl:focus,.fta:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(79,142,247,.1);}
.fta{resize:vertical;min-height:64px;font-family:var(--mono);font-size:11px;}
.fsl option{background:var(--s2);}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:11px;}
.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:11px;}

/* Steps */
.steps{display:flex;align-items:center;margin-bottom:20px;}
.si{display:flex;align-items:center;gap:7px;flex:1;}
.sdot{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:9.5px;font-weight:700;flex-shrink:0;border:2px solid var(--b2);color:var(--text3);}
.sdot.done{background:var(--green);border-color:var(--green);color:#fff;}
.sdot.active{background:var(--accent);border-color:var(--accent);color:#fff;}
.sline{flex:1;height:1px;background:var(--b1);}
.sline.done{background:var(--green);}
.slbl{font-size:9.5px;color:var(--text3);margin-top:2px;}

/* Field row in cred expand */
.frow{display:grid;grid-template-columns:120px 1fr 56px;border:1px solid var(--b1);border-radius:7px;margin-bottom:4px;overflow:hidden;}
.frow:hover{border-color:var(--b2);}
.fl{padding:7px 10px;background:var(--s2);border-right:1px solid var(--b1);font-size:9.5px;font-weight:600;color:var(--text3);display:flex;align-items:center;}
.fv{padding:7px 11px;display:flex;align-items:center;flex:1;min-width:0;font-family:var(--mono);font-size:11px;color:var(--text);overflow:hidden;}
.fa{display:flex;align-items:center;gap:1px;padding:2px;background:var(--s2);border-left:1px solid var(--b1);}
.ib{width:24px;height:24px;border-radius:5px;border:none;cursor:pointer;background:transparent;color:var(--text3);font-size:11px;display:flex;align-items:center;justify-content:center;transition:all .1s;}
.ib:hover{background:var(--s4);color:var(--text);}
.ib.ok{color:var(--green);}

/* Strength */
.sbar{height:3px;background:var(--b2);border-radius:2px;overflow:hidden;margin-top:2px;}
.sbfill{height:100%;border-radius:2px;}
.sbar-lg{height:4px;background:var(--b2);border-radius:2px;overflow:hidden;}

/* Misc */
.mono{font-family:var(--mono);font-size:10.5px;}
.hr{border:none;border-top:1px solid var(--b1);margin:11px 0;}
.empty{text-align:center;padding:32px;color:var(--text3);}
.empty .ei{font-size:34px;margin-bottom:8px;}
.alert{padding:8px 12px;border-radius:var(--r);font-size:11px;display:flex;align-items:flex-start;gap:6px;margin-bottom:9px;}
.alert-err{background:rgba(239,68,68,.07);border:1px solid rgba(239,68,68,.2);color:var(--red);}
.alert-warn{background:rgba(245,158,11,.07);border:1px solid rgba(245,158,11,.2);color:var(--yellow);}
.alert-info{background:rgba(79,142,247,.07);border:1px solid rgba(79,142,247,.2);color:var(--accent);}
.alert-ok{background:rgba(16,185,129,.07);border:1px solid rgba(16,185,129,.2);color:var(--green);}
.toast{position:fixed;bottom:20px;right:20px;z-index:9999;background:var(--s3);border:1px solid var(--b2);border-radius:9px;padding:8px 14px;font-size:11.5px;font-weight:500;display:flex;align-items:center;gap:6px;box-shadow:var(--shadow);animation:fi .2s ease;}

/* Import */
.drop-z{border:2px dashed var(--b2);border-radius:var(--r2);padding:32px 16px;text-align:center;cursor:pointer;transition:all .2s;position:relative;background:var(--s2);}
.drop-z:hover,.drop-z.drag{border-color:var(--accent);background:rgba(79,142,247,.04);}
.drop-z input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;}
.tpl-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-bottom:14px;}
.tpl-item{padding:11px 12px;background:var(--s2);border:1px solid var(--b2);border-radius:var(--r);display:flex;align-items:flex-start;gap:8px;cursor:pointer;transition:all .12s;}
.tpl-item:hover{border-color:var(--accent);background:rgba(79,142,247,.04);}
.prev-tbl{overflow-x:auto;max-height:320px;overflow-y:auto;}
.row-chk{width:14px;height:14px;border-radius:3px;border:2px solid var(--b2);cursor:pointer;background:var(--s3);display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.row-chk.on{background:var(--accent);border-color:var(--accent);}

::-webkit-scrollbar{width:4px;height:4px;}
::-webkit-scrollbar-thumb{background:var(--b2);border-radius:2px;}
`;

// ═══════════════════════════════════════════════════════════════════════════
// SHARED COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════
function Toast({msg,onDone}){
  useEffect(()=>{const t=setTimeout(onDone,2000);return()=>clearTimeout(t);},[]);
  return <div className="toast">✅ {msg}</div>;
}

function StatusBadge({status}){
  const MAP={available:["b-available","Sẵn sàng"],assigned:["b-assigned","Đã cấp"],maintenance:["b-maintenance","Bảo trì"],retired:["b-retired","Thanh lý"],pending:["b-pending","Chờ duyệt"],approved:["b-approved","Đã duyệt"],draft:["b-draft","Nháp"]};
  const [cls,lbl]=MAP[status]||["b-draft",status];
  return <span className={`badge ${cls}`}><span className="dot"/>{lbl}</span>;
}

function Modal({title,size="md",onClose,children,footer}){
  return(
    <div className="ov" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className={`modal modal-${size}`}>
        <div className="mhd"><div className="mtitle">{title}</div><button className="xbtn" onClick={onClose}>✕</button></div>
        <div className="mbd">{children}</div>
        {footer&&<div className="mft">{footer}</div>}
      </div>
    </div>
  );
}

function Steps({cur,labels}){
  return(
    <div className="steps">
      {labels.map((lbl,i)=>{
        const n=i+1,done=cur>n,active=cur===n;
        return(
          <div key={n} className="si">
            {i>0&&<div className={`sline ${cur>n?"done":""}`}/>}
            <div style={{display:"flex",flexDirection:"column",alignItems:"center"}}>
              <div className={`sdot ${done?"done":active?"active":""}`}>{done?"✓":n}</div>
              <div className="slbl">{lbl}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Sortable column header
function Th({col,label,sortKey,sort,onSort}){
  const active=sort.key===sortKey;
  return(
    <th className={active?"sorted":""} onClick={()=>sortKey&&onSort(sortKey)}>
      {label}{sortKey&&<span className="sort-ic">{active?(sort.dir==="asc"?"↑":"↓"):"↕"}</span>}
    </th>
  );
}

function useSort(init){
  const [sort,setSort]=useState(init||{key:null,dir:"asc"});
  const onSort=key=>setSort(s=>({key,dir:s.key===key&&s.dir==="asc"?"desc":"asc"}));
  const sortFn=(arr,getVal)=>{
    if(!sort.key) return arr;
    return [...arr].sort((a,b)=>{
      const av=getVal(a,sort.key)||"", bv=getVal(b,sort.key)||"";
      const cmp=typeof av==="number"?av-bv:String(av).localeCompare(String(bv),"vi");
      return sort.dir==="asc"?cmp:-cmp;
    });
  };
  return {sort,onSort,sortFn};
}

// ═══════════════════════════════════════════════════════════════════════════
// PRINT RECEIPT
// ═══════════════════════════════════════════════════════════════════════════
// KTT LOGO (JPEG encoded as base64)
const KTT_LOGO_B64 = "/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAIIB9ADASIAAhEBAxEB/8QAHAABAAIDAQEBAAAAAAAAAAAAAAQGAwUHAgEI/8QAUhAAAgECAgMIDQoEBAUEAwEBAAECAwQFEQYSIRMxNUFRYXOxFiI0NlRxdIGRk7LB0QcUFTIzU3KSodIjQlKCRFXC8CRDYmSDY6Lh8SVllKPi/8QAGwEBAAIDAQEAAAAAAAAAAAAAAAQFAwYHAgH/xABDEQACAQICBQcMAgEDAwQDAQAAAQIDBAURBhIhMXETFDNBUaGxFiIyNDVSYXKBkcHRU/DhFUKyI4LxQ1RikiQ2wkT/2gAMAwEAAhEDEQA/APxkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB//9k=";

// ─── Generate DOCX in-browser using docx.js CDN ───────────────────────────
async function ensureDocxLib() {
  if (window.docx) return window.docx;
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/docx/8.5.0/docx.umd.min.js";
    s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
  return window.docx;
}

async function generateKTTDocx({ employee, assets, itName, itDept, senderName, senderDept, handoverDate }) {
  const D = await ensureDocxLib();
  const {
    Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun,
    AlignmentType, BorderStyle, WidthType, ShadingType, VerticalAlign,
  } = D;

  // Logo
  const logoBytes = Uint8Array.from(atob(KTT_LOGO_B64), c => c.charCodeAt(0));

  const FONT = "Times New Roman";
  const b1   = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
  const bAll = { top: b1, bottom: b1, left: b1, right: b1 };
  const bNone= { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const bNo  = { top: bNone, bottom: bNone, left: bNone, right: bNone };

  const tx = (text, opts = {}) => new TextRun({ text, font: FONT, size: opts.sz ?? 24, bold: opts.bold ?? false, italics: opts.it ?? false });
  const para = (runs, align = AlignmentType.LEFT, opts = {}) => new Paragraph({
    alignment: align,
    spacing: { before: opts.sb ?? 0, after: opts.sa ?? 0 },
    indent: opts.indent,
    children: Array.isArray(runs) ? runs : [runs],
  });
  const tc = (children, width, opts = {}) => new TableCell({
    borders: opts.borders ?? bAll,
    width: { size: width, type: WidthType.DXA },
    verticalAlign: opts.va ?? VerticalAlign.CENTER,
    shading: opts.fill ? { fill: opts.fill, type: ShadingType.CLEAR } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: Array.isArray(children) ? children : [children],
  });
  const sp = () => new Paragraph({ spacing: { before: 60, after: 60 }, children: [new TextRun({ text: "", font: FONT, size: 22 })] });

  const TW = 9862;
  const HCOLS = [1555, 4966, 1559, 1782];

  const today = new Date();
  const dateStr = `${String(today.getDate()).padStart(2,"0")}/${String(today.getMonth()+1).padStart(2,"0")}/${today.getFullYear()}`;

  // ── HEADER TABLE ─────────────────────────────────────────────────────────
  const hdrTable = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: HCOLS,
    rows: [
      new TableRow({ height: { value: 400, rule: "atLeast" }, children: [
        new TableCell({
          borders: bAll, width: { size: HCOLS[0], type: WidthType.DXA },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 40, bottom: 40, left: 60, right: 60 },
          rowSpan: 4,
          children: [para(new ImageRun({ data: logoBytes, transformation: { width: 115, height: 42 }, type: "jpeg" }), AlignmentType.CENTER)],
        }),
        tc(para(tx("CTY TNHH KIÊN THÀNH TÍN", { bold: true, sz: 24 }), AlignmentType.CENTER), HCOLS[1]),
        tc(para(tx("Mã số Tài liệu:", { sz: 20 })), HCOLS[2]),
        tc(para(tx("KTT-P.NSHC-QT01-F06", { sz: 20, bold: true })), HCOLS[3]),
      ]}),
      new TableRow({ height: { value: 440, rule: "atLeast" }, children: [
        tc(para(tx("BIÊN BẢN BÀN GIAO TÀI SẢN", { bold: true, sz: 28 }), AlignmentType.CENTER), HCOLS[1]),
        tc(para(tx("Phiên bản:", { sz: 20 })), HCOLS[2]),
        tc(para(tx("01", { sz: 20, bold: true })), HCOLS[3]),
      ]}),
      new TableRow({ height: { value: 360, rule: "atLeast" }, children: [
        tc(para(tx("")), HCOLS[1]),
        tc(para(tx("Ngày hiệu lực:", { sz: 20 })), HCOLS[2]),
        tc(para(tx("26/12/2025", { sz: 20, bold: true })), HCOLS[3]),
      ]}),
      new TableRow({ height: { value: 340, rule: "atLeast" }, children: [
        tc(para(tx("")), HCOLS[1]),
        tc(para(tx("Số trang:", { sz: 20 })), HCOLS[2]),
        tc(para(tx("01", { sz: 20, bold: true })), HCOLS[3]),
      ]}),
    ]
  });

  // ── ASSET TABLE ───────────────────────────────────────────────────────────
  const ACOLS = [600, 5200, 1300, 900, 1862];
  const GY = "D9D9D9";
  const assetTable = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: ACOLS,
    rows: [
      new TableRow({ tableHeader: true, height: { value: 480, rule: "atLeast" }, children: [
        tc(para(tx("STT", { bold: true, sz: 22 }), AlignmentType.CENTER), ACOLS[0], { fill: GY }),
        tc(para(tx("Tên tài sản", { bold: true, sz: 22 }), AlignmentType.CENTER), ACOLS[1], { fill: GY }),
        tc(para(tx("Hiện trạng", { bold: true, sz: 22 }), AlignmentType.CENTER), ACOLS[2], { fill: GY }),
        tc(para(tx("Số lượng", { bold: true, sz: 22 }), AlignmentType.CENTER), ACOLS[3], { fill: GY }),
        tc(para(tx("Ghi chú", { bold: true, sz: 22 }), AlignmentType.CENTER), ACOLS[4], { fill: GY }),
      ]}),
      ...assets.map((a, i) => new TableRow({ height: { value: 400, rule: "atLeast" }, children: [
        tc(para(tx(String(i + 1), { sz: 22 }), AlignmentType.CENTER), ACOLS[0]),
        tc(para(tx(a.name, { sz: 22 })), ACOLS[1]),
        tc(para(tx(a.cond === "good" ? "Tốt" : a.cond === "fair" ? "Bình thường" : "Mới", { sz: 22 }), AlignmentType.CENTER), ACOLS[2]),
        tc(para(tx("01", { sz: 22 }), AlignmentType.CENTER), ACOLS[3]),
        tc(para(tx(a.note ?? "", { sz: 22 })), ACOLS[4]),
      ]})),
    ]
  });

  // ── SIGNATURE TABLE ───────────────────────────────────────────────────────
  const h = Math.floor(TW / 2);
  const sigTable = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [h, TW - h],
    rows: [
      new TableRow({ height: { value: 400, rule: "atLeast" }, children: [
        tc(para(tx("CHỮ KÝ BÊN GIAO", { bold: true, sz: 22 }), AlignmentType.CENTER), h),
        tc(para(tx("CHỮ KÝ BÊN NHẬN", { bold: true, sz: 22 }), AlignmentType.CENTER), TW - h),
      ]}),
      new TableRow({ height: { value: 1400, rule: "atLeast" }, children: [
        tc(para(tx("")), h, { borders: { top: bNone, bottom: b1, left: b1, right: b1 } }),
        tc(para(tx("")), TW - h, { borders: { top: bNone, bottom: b1, left: b1, right: b1 } }),
      ]}),
    ]
  });

  // ── BUILD DOC ────────────────────────────────────────────────────────────
  const bp = (runs, opts = {}) => new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: opts.sb ?? 60, after: opts.sa ?? 60 },
    indent: opts.indent,
    children: Array.isArray(runs) ? runs : [runs],
  });

  const doc = new Document({
    styles: { default: { document: { run: { font: FONT, size: 24, color: "000000" } } } },
    sections: [{
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 720, right: 720, bottom: 720, left: 1080 },
        }
      },
      children: [
        hdrTable, sp(),

        bp(tx("I/ THÀNH PHẦN THAM DỰ:", { bold: true }), { sb: 120, sa: 80 }),
        bp([tx("1/ Bên A - Người bàn giao: "), tx(senderName || "Phòng Nhân sự", { bold: true }),
            tx("   Bộ phận: "), tx(senderDept || "Nhân sự")], { indent: { left: 360 } }),
        bp([tx("- Người bàn giao: "), tx(itName || "Phòng IT", { bold: true }),
            tx("   Bộ phận: "), tx(itDept || "IT")], { indent: { left: 360 } }),
        bp([tx("2/ Bên B - Người nhận bàn giao: "), tx(employee.name, { bold: true }),
            tx("   Bộ phận: "), tx(employee.dept)], { indent: { left: 360 } }),
        bp([tx("3/ Ngày bàn giao: "), tx(handoverDate || dateStr, { bold: true })],
           { indent: { left: 360 }, sa: 80 }),

        bp(tx("II/ NỘI DUNG BÀN GIAO:", { bold: true }), { sb: 80, sa: 80 }),
        bp(tx("Bên A tiến hành bàn giao tài sản cho Bên B như sau:"), { sa: 100 }),

        assetTable, sp(),

        bp(tx("Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc."), { sb: 80, sa: 80 }),
        bp(tx("Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.", { bold: true, it: true }), { sa: 120 }),

        sigTable,
      ]
    }]
  });

  const buffer = await Packer.toBlob(doc);
  return buffer;
}

// ═══════════════════════════════════════════════════════════════════════════
// PRINT MODAL — KTT branded
// ═══════════════════════════════════════════════════════════════════════════
function PrintModal({employee, assets, itName, itDept, senderName, senderDept, onClose}){
  const now = new Date();
  const dateStr = `${String(now.getDate()).padStart(2,"0")}/${String(now.getMonth()+1).padStart(2,"0")}/${now.getFullYear()}`;
  const rid = `BG-${Date.now().toString().slice(-6)}`;
  const total = assets.reduce((s,a)=>s+(a.price||0),0);
  const [generating, setGenerating] = useState(false);
  const [genDone, setGenDone] = useState(false);

  const handleDocx = async () => {
    setGenerating(true);
    try {
      const blob = await generateKTTDocx({ employee, assets, itName, itDept, senderName, senderDept, handoverDate: dateStr });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `BB_BanGiao_${employee.name.replace(/\s+/g,"_")}_${rid}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      setGenDone(true);
    } catch(e) {
      alert("Lỗi tạo DOCX: " + e.message);
    }
    setGenerating(false);
  };

  const handlePrint = () => {
    const w = window.open("","_blank");
    w.document.write(`<!DOCTYPE html><html><head><title>Phiếu ${rid}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Times+New+Roman&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
body{font-family:'Times New Roman',serif;color:#1a1a1a;padding:20mm 18mm;max-width:210mm;margin:0 auto;font-size:12pt;}
.header-table{width:100%;border-collapse:collapse;margin-bottom:12pt;}
.header-table td{border:1px solid #000;padding:4pt 6pt;vertical-align:middle;}
.logo-cell{width:130pt;text-align:center;vertical-align:middle;}
.logo-cell img{max-width:110pt;height:auto;}
.company-cell{text-align:center;vertical-align:middle;}
.company-name{font-weight:bold;font-size:13pt;}
.doc-title{font-weight:bold;font-size:14pt;margin-top:4pt;}
.meta-cell{font-size:10pt;}
.meta-label{font-size:9pt;}
.meta-val{font-weight:bold;}
h3{font-size:12pt;font-weight:bold;margin:10pt 0 6pt;}
p{margin:4pt 0;font-size:12pt;}
.indent{margin-left:24pt;}
table.asset{width:100%;border-collapse:collapse;margin:8pt 0;}
table.asset th{background:#d9d9d9;border:1px solid #000;padding:5pt 6pt;font-weight:bold;font-size:11pt;text-align:center;}
table.asset td{border:1px solid #000;padding:5pt 6pt;font-size:11pt;}
table.asset td.center{text-align:center;}
.note-text{font-style:italic;font-weight:bold;margin:8pt 0;}
.sig-table{width:100%;border-collapse:collapse;margin-top:16pt;}
.sig-table td{border:1px solid #000;padding:6pt;text-align:center;font-weight:bold;font-size:11pt;width:50%;}
.sig-space{height:70pt;border-top:none;}
@media print{body{padding:15mm 15mm;} .no-print{display:none;}}
</style></head>
<body>
<table class="header-table">
<tr>
  <td class="logo-cell" rowspan="4"><img src="data:image/jpeg;base64,${KTT_LOGO_B64}" alt="KTT Logo"/></td>
  <td class="company-cell"><div class="company-name">CTY TNHH KIÊN THÀNH TÍN</div></td>
  <td class="meta-cell"><span class="meta-label">Mã số Tài liệu:</span></td>
  <td class="meta-cell"><span class="meta-val">KTT-P.NSHC-QT01-F06</span></td>
</tr>
<tr>
  <td class="company-cell"><div class="doc-title">BIÊN BẢN BÀN GIAO TÀI SẢN</div></td>
  <td class="meta-cell"><span class="meta-label">Phiên bản:</span></td>
  <td class="meta-cell"><span class="meta-val">01</span></td>
</tr>
<tr>
  <td></td>
  <td class="meta-cell"><span class="meta-label">Ngày hiệu lực:</span></td>
  <td class="meta-cell"><span class="meta-val">26/12/2025</span></td>
</tr>
<tr>
  <td></td>
  <td class="meta-cell"><span class="meta-label">Số trang:</span></td>
  <td class="meta-cell"><span class="meta-val">01</span></td>
</tr>
</table>

<h3>I/ THÀNH PHẦN THAM DỰ:</h3>
<p class="indent">1/ Bên A - Người bàn giao: <strong>${senderName||"Phòng Nhân sự"}</strong>&nbsp;&nbsp;&nbsp;Bộ phận: ${senderDept||"Nhân sự"}</p>
<p class="indent">- Người bàn giao: <strong>${itName||"Phòng IT"}</strong>&nbsp;&nbsp;&nbsp;Bộ phận: ${itDept||"IT"}</p>
<p class="indent">2/ Bên B - Người nhận bàn giao: <strong>${employee.name}</strong>&nbsp;&nbsp;&nbsp;Bộ phận: ${employee.dept}</p>
<p class="indent">3/ Ngày bàn giao: <strong>${dateStr}</strong></p>

<h3>II/ NỘI DUNG BÀN GIAO:</h3>
<p>Bên A tiến hành bàn giao tài sản cho Bên B như sau:</p>
<table class="asset">
<thead><tr><th style="width:5%">STT</th><th>Tên tài sản</th><th style="width:12%">Hiện trạng</th><th style="width:8%">Số lượng</th><th style="width:18%">Ghi chú</th></tr></thead>
<tbody>
${assets.map((a,i)=>`<tr><td class="center">${i+1}</td><td>${a.name}</td><td class="center">${a.cond==="good"?"Tốt":a.cond==="fair"?"Bình thường":"Mới"}</td><td class="center">01</td><td>${a.note||""}</td></tr>`).join("")}
</tbody>
</table>

<p style="margin-top:8pt;">Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc.</p>
<p class="note-text">Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.</p>

<table class="sig-table">
<tr><td>CHỮ KÝ BÊN GIAO</td><td>CHỮ KÝ BÊN NHẬN</td></tr>
<tr><td class="sig-space" style="border-top:none;height:70pt;"></td><td class="sig-space" style="border-top:none;height:70pt;"></td></tr>
</table>
</body></html>`);
    w.document.close();
    w.print();
  };

  return(
    <Modal title="📄 Biên Bản Bàn Giao Tài Sản — KTT" size="lg" onClose={onClose}
      footer={
        <div style={{display:"flex",gap:7,width:"100%",alignItems:"center"}}>
          <button className="btn btn-ghost" onClick={onClose}>Đóng</button>
          <div style={{flex:1}}/>
          <button className="btn btn-secondary" onClick={handlePrint}>🖨️ In trực tiếp</button>
          <button className="btn btn-primary" onClick={handleDocx} disabled={generating}>
            {generating?"⏳ Đang tạo...":genDone?"✅ Tải lại DOCX":"📄 Xuất DOCX"}
          </button>
        </div>
      }>
      {/* Preview */}
      <div style={{background:"#fff",borderRadius:9,padding:20,color:"#1a1a1a",fontFamily:"'Times New Roman',serif",fontSize:11}}>
        {/* Header */}
        <table style={{width:"100%",borderCollapse:"collapse",marginBottom:10}}>
          <tbody>
            <tr>
              <td rowSpan={4} style={{border:"1px solid #000",padding:"4px 8px",width:120,textAlign:"center",verticalAlign:"middle"}}>
                <img src={`data:image/jpeg;base64,${KTT_LOGO_B64}`} alt="KTT" style={{width:100,height:"auto"}}/>
              </td>
              <td style={{border:"1px solid #000",padding:"4px 8px",textAlign:"center",fontWeight:"bold",fontSize:12}}>CTY TNHH KIÊN THÀNH TÍN</td>
              <td style={{border:"1px solid #000",padding:"3px 7px",fontSize:9,color:"#333"}}>Mã số Tài liệu:</td>
              <td style={{border:"1px solid #000",padding:"3px 7px",fontWeight:"bold",fontSize:10}}>KTT-P.NSHC-QT01-F06</td>
            </tr>
            <tr>
              <td style={{border:"1px solid #000",padding:"4px 8px",textAlign:"center",fontWeight:"bold",fontSize:13}}>BIÊN BẢN BÀN GIAO TÀI SẢN</td>
              <td style={{border:"1px solid #000",padding:"3px 7px",fontSize:9,color:"#333"}}>Phiên bản:</td>
              <td style={{border:"1px solid #000",padding:"3px 7px",fontWeight:"bold",fontSize:10}}>01</td>
            </tr>
            <tr>
              <td style={{border:"1px solid #000",padding:"3px 7px"}}></td>
              <td style={{border:"1px solid #000",padding:"3px 7px",fontSize:9,color:"#333"}}>Ngày hiệu lực:</td>
              <td style={{border:"1px solid #000",padding:"3px 7px",fontWeight:"bold",fontSize:10}}>26/12/2025</td>
            </tr>
            <tr>
              <td style={{border:"1px solid #000",padding:"3px 7px"}}></td>
              <td style={{border:"1px solid #000",padding:"3px 7px",fontSize:9,color:"#333"}}>Số trang:</td>
              <td style={{border:"1px solid #000",padding:"3px 7px",fontWeight:"bold",fontSize:10}}>01</td>
            </tr>
          </tbody>
        </table>

        {/* Section I */}
        <div style={{fontWeight:"bold",margin:"8px 0 5px",fontSize:11}}>I/ THÀNH PHẦN THAM DỰ:</div>
        <div style={{marginLeft:18,lineHeight:1.8,fontSize:11}}>
          <div>1/ Bên A - Người bàn giao: <strong>{senderName||"Phòng Nhân sự"}</strong>&nbsp;&nbsp; Bộ phận: {senderDept||"Nhân sự"}</div>
          <div>- Người bàn giao: <strong>{itName||"Phòng IT"}</strong>&nbsp;&nbsp; Bộ phận: {itDept||"IT"}</div>
          <div>2/ Bên B - Người nhận bàn giao: <strong>{employee.name}</strong>&nbsp;&nbsp; Bộ phận: {employee.dept}</div>
          <div>3/ Ngày bàn giao: <strong>{dateStr}</strong></div>
        </div>

        {/* Section II */}
        <div style={{fontWeight:"bold",margin:"10px 0 5px",fontSize:11}}>II/ NỘI DUNG BÀN GIAO:</div>
        <div style={{marginBottom:7,fontSize:11}}>Bên A tiến hành bàn giao tài sản cho Bên B như sau:</div>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:10.5}}>
          <thead>
            <tr style={{background:"#d9d9d9"}}>
              {["STT","Tên tài sản","Hiện trạng","Số lượng","Ghi chú"].map(h=>(
                <th key={h} style={{border:"1px solid #000",padding:"4px 6px",fontWeight:"bold",textAlign:"center",fontSize:10}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {assets.map((a,i)=>(
              <tr key={a.id}>
                <td style={{border:"1px solid #000",padding:"4px 6px",textAlign:"center"}}>{i+1}</td>
                <td style={{border:"1px solid #000",padding:"4px 6px"}}>{a.name}</td>
                <td style={{border:"1px solid #000",padding:"4px 6px",textAlign:"center"}}>{a.cond==="good"?"Tốt":a.cond==="fair"?"Bình thường":"Mới"}</td>
                <td style={{border:"1px solid #000",padding:"4px 6px",textAlign:"center"}}>01</td>
                <td style={{border:"1px solid #000",padding:"4px 6px"}}>{a.note||""}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{margin:"7px 0",fontSize:11}}>Bên B sau khi nhận bàn giao có trách nhiệm kiểm tra hiện trạng, bảo quản, sử dụng tài sản hợp lý phục vụ cho công việc.</div>
        <div style={{fontStyle:"italic",fontWeight:"bold",fontSize:11,margin:"5px 0 10px"}}>Các lưu ý và hướng dẫn sử dụng sẽ được hướng dẫn theo chính sách công ty.</div>

        {/* Signatures */}
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <tbody>
            <tr>
              <td style={{border:"1px solid #000",padding:"5px",textAlign:"center",fontWeight:"bold",fontSize:11,width:"50%"}}>CHỮ KÝ BÊN GIAO</td>
              <td style={{border:"1px solid #000",padding:"5px",textAlign:"center",fontWeight:"bold",fontSize:11}}>CHỮ KÝ BÊN NHẬN</td>
            </tr>
            <tr>
              <td style={{border:"1px solid #000",borderTop:"none",height:60,padding:"5px",verticalAlign:"bottom",textAlign:"center",fontSize:10,color:"#888"}}>{itName||"Phòng IT"}</td>
              <td style={{border:"1px solid #000",borderTop:"none",height:60,padding:"5px",verticalAlign:"bottom",textAlign:"center",fontSize:10,color:"#888"}}>{employee.name}</td>
            </tr>
          </tbody>
        </table>
        {genDone&&<div style={{marginTop:9,padding:"6px 10px",background:"#f0fdf4",border:"1px solid #bbf7d0",borderRadius:6,fontSize:10.5,color:"#166534"}}>✅ File DOCX đã được tải xuống!</div>}
      </div>
    </Modal>
  );
}


// ═══════════════════════════════════════════════════════════════════════════
// ASSIGN MODAL
// ═══════════════════════════════════════════════════════════════════════════
function AssignModal({employees,assets,onClose,onDone}){
  const [step,setStep]=useState(1);
  const [empId,setEmpId]=useState("");
  const [sel,setSel]=useState([]);
  const [note,setNote]=useState("");
  const [confirmed,setConfirmed]=useState(false);
  const [showPrint,setShowPrint]=useState(false);
  const [senderName,setSenderName]=useState("Trần Thúy Ngọc");
  const [senderDept,setSenderDept]=useState("Nhân sự");
  const [itSignerName,setItSignerName]=useState("Đặng Hoàng Ân");
  const emp=getEmp(employees,empId);
  // Only show available assets (not already assigned)
  const avail=assets.filter(a=>a.status==="available");
  const tog=id=>setSel(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);
  const chosen=sel.map(id=>getAst(assets,id)).filter(Boolean);

  // Called ONCE when user confirms — updates assets immediately
  const handleConfirm=()=>{
    onDone(empId,sel,note); // <-- update status right away
    setConfirmed(true);
    setStep(4); // success step
  };

  if(showPrint&&emp) return <PrintModal employee={emp} assets={chosen} itName={itSignerName} itDept="IT" senderName={senderName} senderDept={senderDept} onClose={()=>onClose()}/>;

  return(
    <Modal title="Cấp phát tài sản" size="lg" onClose={onClose}
      footer={<>
        {step>1&&step<4&&<button className="btn btn-ghost" onClick={()=>setStep(s=>s-1)}>← Quay lại</button>}
        {step<4&&<button className="btn btn-ghost" onClick={onClose}>Hủy</button>}
        {step===1&&<button className="btn btn-primary" disabled={!empId} onClick={()=>setStep(2)}>Tiếp →</button>}
        {step===2&&<button className="btn btn-primary" disabled={!sel.length} onClick={()=>setStep(3)}>Tiếp →</button>}
        {step===3&&<button className="btn btn-success" onClick={handleConfirm}>✅ Xác nhận cấp phát</button>}
        {step===4&&<><button className="btn btn-secondary" onClick={()=>setShowPrint(true)}>🖨️ In Biên Bản</button><button className="btn btn-primary" onClick={onClose}>Đóng</button></>}
      </>}>
      <Steps cur={step} labels={["Nhân sự","Tài sản","Xác nhận","Hoàn tất"]}/>
      {step===1&&(
        <div>
          <div className="g3" style={{marginBottom:0}}>
            <div className="fg"><label className="flbl">Người bàn giao (Bên A)</label><input className="fi" value={senderName} onChange={e=>setSenderName(e.target.value)} placeholder="Họ tên người bàn giao"/></div>
            <div className="fg"><label className="flbl">Bộ phận Bên A</label><input className="fi" value={senderDept} onChange={e=>setSenderDept(e.target.value)} placeholder="Phòng ban"/></div>
            <div className="fg"><label className="flbl">Người IT bàn giao</label><input className="fi" value={itSignerName} onChange={e=>setItSignerName(e.target.value)} placeholder="Tên nhân viên IT"/></div>
          </div>
          <div className="fg"><label className="flbl">Nhân viên nhận (Bên B)<span className="req">*</span></label>
            <select className="fsl" value={empId} onChange={e=>setEmpId(e.target.value)}>
              <option value="">-- Chọn --</option>
              {employees.map(e=><option key={e.id} value={e.id}>{e.name} — {e.dept}</option>)}
            </select>
          </div>
          {emp&&<div style={{background:"var(--s2)",borderRadius:9,padding:12,border:"1px solid var(--b2)"}}>
            <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:9}}>
              <div style={{width:36,height:36,borderRadius:"50%",background:"linear-gradient(135deg,var(--accent),#6C63FF)",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,color:"#fff",fontSize:11}}>{emp.av}</div>
              <div><div style={{fontWeight:700,fontSize:12}}>{emp.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{emp.pos} · {emp.dept}</div></div>
            </div>
            <div style={{fontSize:9.5,color:"var(--text3)",marginBottom:5,fontWeight:600,textTransform:"uppercase",letterSpacing:".5px"}}>Tài sản hiện có</div>
            {assets.filter(a=>a.emp===emp.id).length===0
              ?<div style={{fontSize:11,color:"var(--text3)",fontStyle:"italic"}}>Chưa có tài sản</div>
              :assets.filter(a=>a.emp===emp.id).map(a=>(
                <div key={a.id} style={{display:"flex",alignItems:"center",gap:7,padding:"6px 8px",background:"var(--s3)",borderRadius:6,marginBottom:4}}>
                  <span style={{fontSize:13}}>{catIcon(a.cat)}</span>
                  <div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:9.5,color:"var(--text3)"}}>{a.serial}</div></div>
                  <StatusBadge status="assigned"/>
                </div>
              ))}
          </div>}
        </div>
      )}
      {step===2&&(
        <div>
          <div style={{fontSize:11,color:"var(--text2)",marginBottom:9}}>Chọn tài sản cho <strong>{emp?.name}</strong>:</div>
          {sel.length>0&&<div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:8}}>{chosen.map(a=><span key={a.id} style={{display:"inline-flex",alignItems:"center",gap:4,padding:"2px 7px",background:"rgba(79,142,247,.1)",border:"1px solid rgba(79,142,247,.2)",borderRadius:5,fontSize:10,color:"var(--accent)"}}>{catIcon(a.cat)} {a.name}<span onClick={()=>tog(a.id)} style={{cursor:"pointer",marginLeft:2,color:"var(--text3)"}}>×</span></span>)}</div>}
          <div style={{maxHeight:260,overflowY:"auto",display:"flex",flexDirection:"column",gap:4}}>
            {avail.map(a=>(
              <div key={a.id} onClick={()=>tog(a.id)} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",background:sel.includes(a.id)?"rgba(79,142,247,.07)":"var(--s2)",border:`1px solid ${sel.includes(a.id)?"var(--accent)":"var(--b1)"}`,borderRadius:7,cursor:"pointer",transition:"all .1s"}}>
                <div style={{width:14,height:14,borderRadius:3,border:`2px solid ${sel.includes(a.id)?"var(--accent)":"var(--b2)"}`,background:sel.includes(a.id)?"var(--accent)":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{sel.includes(a.id)&&<span style={{color:"#fff",fontSize:8}}>✓</span>}</div>
                <span style={{fontSize:14}}>{catIcon(a.cat)}</span>
                <div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:9.5,color:"var(--text3)"}}>{a.brand} · {a.serial}</div></div>
                <div style={{textAlign:"right"}}><div style={{fontFamily:"var(--mono)",fontSize:10,color:"var(--text2)"}}>{fmtVND(a.price)}</div></div>
              </div>
            ))}
          </div>
          <div className="fg" style={{marginTop:9}}><label className="flbl">Ghi chú</label><textarea className="fta" value={note} onChange={e=>setNote(e.target.value)} placeholder="Lý do, điều kiện bàn giao..."/></div>
        </div>
      )}
      {step===3&&emp&&(
        <div>
          <div style={{background:"var(--s2)",borderRadius:8,padding:11,marginBottom:11}}>
            <div style={{fontSize:9.5,color:"var(--text3)",fontWeight:700,textTransform:"uppercase",marginBottom:4}}>Người nhận</div>
            <div style={{fontWeight:700,fontSize:12}}>{emp.name}</div>
            <div style={{fontSize:10.5,color:"var(--text3)"}}>{emp.pos} · {emp.dept}</div>
          </div>
          <div style={{fontSize:9.5,color:"var(--text3)",fontWeight:700,textTransform:"uppercase",marginBottom:6}}>Tài sản bàn giao ({chosen.length})</div>
          {chosen.map((a,i)=>(
            <div key={a.id} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 10px",background:"var(--s2)",borderRadius:7,marginBottom:4}}>
              <span style={{fontSize:11,color:"var(--text3)",fontWeight:700,width:16}}>{i+1}</span>
              <span style={{fontSize:14}}>{catIcon(a.cat)}</span>
              <div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:9.5,color:"var(--text3)"}}>{a.serial}</div></div>
              <span style={{fontFamily:"var(--mono)",fontSize:10}}>{fmtVND(a.price)}</span>
            </div>
          ))}
          <div style={{display:"flex",justifyContent:"space-between",background:"rgba(16,185,129,.07)",border:"1px solid rgba(16,185,129,.2)",borderRadius:7,padding:"8px 12px",marginTop:8}}>
            <span style={{fontWeight:600,fontSize:11}}>Tổng giá trị</span>
            <span style={{fontWeight:800,color:"var(--green)",fontFamily:"var(--mono)"}}>{fmtVND(chosen.reduce((s,a)=>s+(a.price||0),0))}</span>
          </div>
        </div>
      )}
      {step===4&&emp&&(
        <div style={{textAlign:"center",padding:"20px 0 8px"}}>
          <div style={{fontSize:44,marginBottom:10}}>✅</div>
          <div style={{fontFamily:"var(--display)",fontSize:16,fontWeight:800,marginBottom:6,color:"var(--green)"}}>Cấp phát thành công!</div>
          <div style={{fontSize:11.5,color:"var(--text2)",marginBottom:14}}>
            Đã bàn giao <strong>{chosen.length} thiết bị</strong> cho <strong>{emp.name}</strong>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:4,maxWidth:320,margin:"0 auto",marginBottom:14}}>
            {chosen.map((a,i)=>(
              <div key={a.id} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 10px",background:"rgba(16,185,129,.06)",border:"1px solid rgba(16,185,129,.15)",borderRadius:7}}>
                <span style={{fontSize:13}}>{catIcon(a.cat)}</span>
                <div style={{flex:1,textAlign:"left"}}><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:9.5,color:"var(--text3)"}}>{a.serial}</div></div>
                <span style={{fontSize:9,color:"var(--green)",fontWeight:700}}>✓ Đã cấp</span>
              </div>
            ))}
          </div>
          <div style={{fontSize:10.5,color:"var(--text3)"}}>Nhấn <strong>In Biên Bản</strong> để xuất file DOCX theo mẫu KTT</div>
        </div>
      )}
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════
function Dashboard({employees,assets,purchase,creds,onNav}){
  const assigned=assets.filter(a=>a.status==="assigned").length;
  const avail=assets.filter(a=>a.status==="available").length;
  const pendPR=purchase.filter(p=>p.status==="pending").length;
  const weakC=creds.filter(c=>c.strength<65).length;
  return(
    <div>
      <div className="stats">
        <div className="stat blue"><div className="stat-icon">🖥️</div><div className="stat-label">Tổng tài sản</div><div className="stat-num">{assets.length}</div></div>
        <div className="stat green"><div className="stat-icon">✅</div><div className="stat-label">Đang dùng</div><div className="stat-num">{assigned}</div></div>
        <div className="stat yellow"><div className="stat-icon">📦</div><div className="stat-label">Sẵn sàng cấp</div><div className="stat-num">{avail}</div></div>
        <div className="stat red"><div className="stat-icon">🔐</div><div className="stat-label">Credentials</div><div className="stat-num">{creds.length}</div></div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        {/* Recent assets */}
        <div className="tbl-card">
          <div className="tbl-top"><span className="tbl-title">Tài sản gần đây</span><span className="tbl-count">{assets.length}</span><button className="btn btn-xs btn-ghost" style={{marginLeft:"auto"}} onClick={()=>onNav("assets")}>Xem tất cả →</button></div>
          <table>
            <thead><tr><th>Thiết bị</th><th>Trạng thái</th><th>Người dùng</th></tr></thead>
            <tbody>{assets.slice(0,6).map(a=>{
              const emp=a.emp?getEmp(employees,a.emp):null;
              return <tr key={a.id}><td><div style={{display:"flex",alignItems:"center",gap:6}}><span style={{fontSize:13}}>{catIcon(a.cat)}</span><div><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:9.5,color:"var(--text3)"}}>{a.brand}</div></div></div></td><td><StatusBadge status={a.status}/></td><td>{emp?<div className="emp-chip"><div className="emp-av">{emp.av}</div><span style={{fontSize:10.5}}>{emp.name}</span></div>:<span style={{color:"var(--text3)",fontSize:10.5}}>—</span>}</td></tr>;
            })}</tbody>
          </table>
        </div>
        {/* Purchase requests */}
        <div className="tbl-card">
          <div className="tbl-top"><span className="tbl-title">Yêu cầu mua sắm</span>{pendPR>0&&<span className="tbl-count" style={{background:"rgba(245,158,11,.1)",color:"var(--yellow)"}}>⚠ {pendPR} chờ duyệt</span>}<button className="btn btn-xs btn-ghost" style={{marginLeft:"auto"}} onClick={()=>onNav("purchase")}>Xem tất cả →</button></div>
          <table>
            <thead><tr><th>Tiêu đề</th><th>Tổng</th><th>Trạng thái</th></tr></thead>
            <tbody>{purchase.map(p=>(
              <tr key={p.id}><td><div style={{fontSize:11,fontWeight:600,maxWidth:180,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p.title}</div><div style={{fontSize:9.5,color:"var(--text3)"}}>{fmtDate(p.date)}</div></td><td style={{fontFamily:"var(--mono)",fontSize:10.5}}>{fmtVND(p.total)}</td><td><StatusBadge status={p.status}/></td></tr>
            ))}</tbody>
          </table>
        </div>
        {/* Warnings */}
        <div className="card card-p" style={{gridColumn:"1/-1"}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:11}}><span style={{fontFamily:"var(--display)",fontSize:12.5,fontWeight:800}}>⚡ Cần chú ý</span></div>
          <div style={{display:"flex",gap:9,flexWrap:"wrap"}}>
            {weakC>0&&<div style={{flex:1,minWidth:200,padding:"10px 13px",background:"rgba(239,68,68,.07)",border:"1px solid rgba(239,68,68,.2)",borderRadius:8}}><div style={{fontSize:9.5,color:"var(--red)",fontWeight:700,textTransform:"uppercase",marginBottom:3}}>🔴 Mật khẩu yếu</div><div style={{fontSize:11,color:"var(--text2)"}}>{weakC} credentials dưới 65% · <span style={{color:"var(--accent)",cursor:"pointer",fontWeight:600}} onClick={()=>onNav("vault")}>Cập nhật ngay</span></div></div>}
            {creds.filter(c=>isSoon(c.expiry)).length>0&&<div style={{flex:1,minWidth:200,padding:"10px 13px",background:"rgba(245,158,11,.07)",border:"1px solid rgba(245,158,11,.2)",borderRadius:8}}><div style={{fontSize:9.5,color:"var(--yellow)",fontWeight:700,textTransform:"uppercase",marginBottom:3}}>⚠ Sắp hết hạn</div><div style={{fontSize:11,color:"var(--text2)"}}>{creds.filter(c=>isSoon(c.expiry)).length} credentials hết hạn trong 60 ngày</div></div>}
            {assets.filter(a=>isSoon(a.warranty)).length>0&&<div style={{flex:1,minWidth:200,padding:"10px 13px",background:"rgba(108,99,255,.07)",border:"1px solid rgba(108,99,255,.2)",borderRadius:8}}><div style={{fontSize:9.5,color:"#6C63FF",fontWeight:700,textTransform:"uppercase",marginBottom:3}}>📅 Bảo hành sắp hết</div><div style={{fontSize:11,color:"var(--text2)"}}>{assets.filter(a=>isSoon(a.warranty)).length} thiết bị hết bảo hành trong 60 ngày</div></div>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ASSETS PAGE — TABLE WITH EXPANDABLE ROW
// ═══════════════════════════════════════════════════════════════════════════
function AssetsPage({employees,assets,setAssets}){
  const [filter,setFilter]=useState("all");
  const [search,setSearch]=useState("");
  const [expanded,setExpanded]=useState(null);
  const {sort,onSort,sortFn}=useSort({key:"name",dir:"asc"});

  const filtered=sortFn(
    assets.filter(a=>(filter==="all"||a.status===filter)&&[a.name,a.brand,a.model,a.serial,a.cat].join(" ").toLowerCase().includes(search.toLowerCase())),
    (a,k)=>({name:a.name,brand:a.brand,price:a.price,bought:a.bought}[k])
  );

  return(
    <div>
      <div style={{display:"flex",gap:8,marginBottom:12,alignItems:"center",flexWrap:"wrap"}}>
        <div className="fbar">
          {[["all","Tất cả"],["available","Sẵn sàng"],["assigned","Đã cấp"],["maintenance","Bảo trì"]].map(([v,l])=><button key={v} className={`fchip ${filter===v?"on":""}`} onClick={()=>setFilter(v)}>{l}</button>)}
        </div>
        <div style={{marginLeft:"auto",display:"flex",gap:7}}>
          <div className="search"><span style={{color:"var(--text3)"}}>🔍</span><input placeholder="Tìm thiết bị..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
        </div>
      </div>
      <div className="tbl-card">
        <div className="tbl-top"><span className="tbl-title">Danh sách tài sản</span><span className="tbl-count">{filtered.length}</span></div>
        <div className="tbl-wrap">
          <table>
            <thead><tr>
              <th style={{width:30}}></th>
              <Th label="Thiết bị"   sortKey="name"   sort={sort} onSort={onSort}/>
              <Th label="Brand"      sortKey="brand"  sort={sort} onSort={onSort}/>
              <th>Serial</th>
              <th>Loại</th>
              <Th label="Ngày mua"   sortKey="bought" sort={sort} onSort={onSort}/>
              <Th label="Giá trị"    sortKey="price"  sort={sort} onSort={onSort}/>
              <th>Trạng thái</th>
              <th>Người dùng</th>
              <th>Bảo hành</th>
            </tr></thead>
            <tbody>
              {filtered.map(a=>{
                const emp=a.emp?getEmp(employees,a.emp):null;
                const isOpen=expanded===a.id;
                const expW=isSoon(a.warranty);
                return(
                  <>
                    <tr key={a.id} className={`data-row ${isOpen?"expanded":""}`} onClick={()=>setExpanded(isOpen?null:a.id)}>
                      <td><span className={`row-chev ${isOpen?"open":""}`}>▶</span></td>
                      <td><div style={{display:"flex",alignItems:"center",gap:7}}>
                        <div style={{width:28,height:28,borderRadius:6,background:"var(--s3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>{catIcon(a.cat)}</div>
                        <div><div style={{fontSize:11.5,fontWeight:600}}>{a.name}</div><div style={{fontSize:9.5,color:"var(--text3)"}}>{a.model}</div></div>
                      </div></td>
                      <td style={{fontSize:11,color:"var(--text2)"}}>{a.brand}</td>
                      <td><span className="mono">{a.serial}</span></td>
                      <td><span style={{fontSize:10,padding:"1px 6px",background:"var(--s3)",borderRadius:5,color:"var(--text2)"}}>{a.cat}</span></td>
                      <td style={{fontSize:11,color:"var(--text2)"}}>{fmtDate(a.bought)}</td>
                      <td><span style={{fontFamily:"var(--mono)",fontSize:10.5,fontWeight:600}}>{fmtVND(a.price)}</span></td>
                      <td><StatusBadge status={a.status}/></td>
                      <td>{emp?<div className="emp-chip"><div className="emp-av">{emp.av}</div><span style={{fontSize:10.5}}>{emp.name}</span></div>:<span style={{color:"var(--text3)",fontSize:10.5}}>—</span>}</td>
                      <td style={{fontSize:10.5,color:expW?"var(--yellow)":"var(--text3)",fontFamily:"var(--mono)"}}>{fmtDate(a.warranty)}</td>
                    </tr>
                    {isOpen&&(
                      <tr key={a.id+"-exp"} className="expand-row">
                        <td colSpan={10}>
                          <div className="expand-inner">
                            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:9,marginBottom:12}}>
                              {[["ID tài sản",a.id],["Model",a.model],["Tình trạng",{good:"Tốt",fair:"Bình thường",bad:"Kém"}[a.cond]||a.cond],["Bảo hành đến",fmtDate(a.warranty)]].map(([l,v])=>(
                                <div key={l} style={{padding:"8px 10px",background:"var(--s2)",borderRadius:7,border:"1px solid var(--b1)"}}>
                                  <div style={{fontSize:9,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".5px",fontWeight:600,marginBottom:2}}>{l}</div>
                                  <div style={{fontSize:11.5,fontWeight:500,fontFamily:"var(--mono)"}}>{v}</div>
                                </div>
                              ))}
                            </div>
                            {emp&&<div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",background:"rgba(79,142,247,.06)",border:"1px solid rgba(79,142,247,.15)",borderRadius:7,fontSize:11}}>
                              <div className="emp-av" style={{width:24,height:24,fontSize:8}}>{emp.av}</div>
                              <span style={{fontWeight:600}}>{emp.name}</span><span style={{color:"var(--text3)"}}>·</span><span style={{color:"var(--text2)"}}>{emp.pos}</span><span style={{color:"var(--text3)"}}>·</span><span style={{color:"var(--text2)"}}>{emp.email}</span>
                            </div>}
                            <div style={{display:"flex",gap:6,marginTop:10}}>
                              {a.status!=="assigned"&&<button className="btn btn-sm btn-primary">📋 Cấp phát</button>}
                              {a.status==="assigned"&&<button className="btn btn-sm btn-secondary">↩ Thu hồi</button>}
                              <button className="btn btn-sm btn-secondary" onClick={()=>setAssets(p=>p.map(x=>x.id===a.id?{...x,status:"maintenance"}:x))}>🔧 Bảo trì</button>
                              <button className="btn btn-sm btn-ghost">✏️ Sửa</button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
          {filtered.length===0&&<div className="empty"><div className="ei">💻</div><div style={{fontSize:12,fontWeight:600}}>Không có tài sản nào</div></div>}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// PURCHASE PAGE
// ═══════════════════════════════════════════════════════════════════════════
function PurchasePage({purchase,setPurchase}){
  const [filter,setFilter]=useState("all");
  const [expanded,setExpanded]=useState(null);
  const [showCreate,setShowCreate]=useState(false);
  const [title,setTitle]=useState(""); const [items,setItems]=useState([{name:"",qty:1,price:0}]); const [note,setNote]=useState("");
  const {sort,onSort,sortFn}=useSort({key:"date",dir:"desc"});
  const filtered=sortFn(purchase.filter(p=>filter==="all"||p.status===filter),(p,k)=>({title:p.title,date:p.date,total:p.total}[k]));
  const addItem=()=>setItems(p=>[...p,{name:"",qty:1,price:0}]);
  const upItem=(i,k,v)=>setItems(p=>p.map((x,idx)=>idx===i?{...x,[k]:v}:x));
  const total=items.reduce((s,i)=>s+(Number(i.qty)*Number(i.price)),0);
  const submit=status=>{
    setPurchase(p=>[{id:`PR${Date.now()}`,title,items,status,date:new Date().toISOString().slice(0,10),total,note},...p]);
    setShowCreate(false);setTitle("");setItems([{name:"",qty:1,price:0}]);setNote("");
  };
  return(
    <div>
      <div style={{display:"flex",gap:8,marginBottom:12,alignItems:"center"}}>
        <div className="fbar">
          {[["all","Tất cả"],["draft","Nháp"],["pending","Chờ duyệt"],["approved","Đã duyệt"]].map(([v,l])=><button key={v} className={`fchip ${filter===v?"on":""}`} onClick={()=>setFilter(v)}>{l}</button>)}
        </div>
        <button className="btn btn-primary" style={{marginLeft:"auto"}} onClick={()=>setShowCreate(true)}>+ Tạo yêu cầu</button>
      </div>
      <div className="tbl-card">
        <div className="tbl-top"><span className="tbl-title">Yêu cầu mua sắm</span><span className="tbl-count">{filtered.length}</span></div>
        <div className="tbl-wrap">
          <table>
            <thead><tr>
              <th style={{width:30}}></th>
              <Th label="Tiêu đề" sortKey="title" sort={sort} onSort={onSort}/>
              <th>Thiết bị</th>
              <Th label="Ngày tạo" sortKey="date"  sort={sort} onSort={onSort}/>
              <Th label="Tổng DK"  sortKey="total" sort={sort} onSort={onSort}/>
              <th>Trạng thái</th>
              <th>Hành động</th>
            </tr></thead>
            <tbody>
              {filtered.map(pr=>{
                const isOpen=expanded===pr.id;
                return(
                  <>
                    <tr key={pr.id} className={`data-row ${isOpen?"expanded":""}`} onClick={()=>setExpanded(isOpen?null:pr.id)}>
                      <td><span className={`row-chev ${isOpen?"open":""}`}>▶</span></td>
                      <td><div style={{fontSize:11.5,fontWeight:600}}>{pr.title}</div><span className="mono" style={{color:"var(--text3)"}}>{pr.id}</span></td>
                      <td><div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{pr.items.map((it,i)=><span key={i} style={{fontSize:9.5,padding:"1px 5px",background:"var(--s3)",borderRadius:4,color:"var(--text2)"}}>📦 {it.name} ×{it.qty}</span>)}</div></td>
                      <td style={{fontSize:11,color:"var(--text2)"}}>{fmtDate(pr.date)}</td>
                      <td style={{fontFamily:"var(--mono)",fontSize:10.5,fontWeight:600}}>{fmtVND(pr.total)}</td>
                      <td><StatusBadge status={pr.status}/></td>
                      <td onClick={e=>e.stopPropagation()}>
                        <div style={{display:"flex",gap:5"}}>
                          {pr.status==="pending"&&<><button className="btn btn-xs btn-success" onClick={()=>setPurchase(p=>p.map(x=>x.id===pr.id?{...x,status:"approved"}:x))}>✓</button><button className="btn btn-xs btn-danger">✗</button></>}
                          {pr.status==="draft"&&<button className="btn btn-xs btn-primary" onClick={()=>setPurchase(p=>p.map(x=>x.id===pr.id?{...x,status:"pending"}:x))}>📤 Gửi</button>}
                          {pr.status==="approved"&&<button className="btn btn-xs btn-secondary">🏷 Nhập kho</button>}
                        </div>
                      </td>
                    </tr>
                    {isOpen&&(
                      <tr key={pr.id+"-exp"} className="expand-row">
                        <td colSpan={7}>
                          <div className="expand-inner">
                            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:10}}>
                              {pr.items.map((it,i)=>(
                                <div key={i} style={{padding:"8px 10px",background:"var(--s2)",borderRadius:7,border:"1px solid var(--b1)"}}>
                                  <div style={{fontSize:9,color:"var(--text3)",textTransform:"uppercase",fontWeight:600,marginBottom:3}}>Thiết bị {i+1}</div>
                                  <div style={{fontSize:11.5,fontWeight:600}}>{it.name}</div>
                                  <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}><span style={{fontSize:10,color:"var(--text3)"}}>Số lượng: {it.qty}</span><span style={{fontFamily:"var(--mono)",fontSize:10,fontWeight:600}}>{fmtVND(it.price)}/cái</span></div>
                                </div>
                              ))}
                            </div>
                            {pr.note&&<div style={{fontSize:11,color:"var(--text2)",padding:"7px 10px",background:"var(--s2)",borderRadius:6,fontStyle:"italic"}}>"{pr.note}"</div>}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
          {filtered.length===0&&<div className="empty"><div className="ei">🛒</div><div style={{fontSize:12,fontWeight:600}}>Chưa có yêu cầu</div></div>}
        </div>
      </div>
      {showCreate&&(
        <Modal title="Tạo yêu cầu mua thiết bị" size="lg" onClose={()=>setShowCreate(false)}
          footer={<><button className="btn btn-ghost" onClick={()=>setShowCreate(false)}>Hủy</button><button className="btn btn-secondary" onClick={()=>submit("draft")}>Lưu nháp</button><button className="btn btn-primary" disabled={!title} onClick={()=>submit("pending")}>📤 Gửi duyệt</button></>}>
          <div className="fg"><label className="flbl">Tiêu đề<span className="req">*</span></label><input className="fi" value={title} onChange={e=>setTitle(e.target.value)} placeholder="VD: Mua laptop cho team QA Q2/2025"/></div>
          <div style={{marginBottom:11}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}><label className="flbl" style={{margin:0}}>Thiết bị cần mua</label><button className="btn btn-xs btn-secondary" onClick={addItem}>+ Thêm</button></div>
            {items.map((it,i)=>(
              <div key={i} style={{display:"grid",gridTemplateColumns:"1fr 50px 140px 22px",gap:5,marginBottom:5}}>
                <input className="fi" value={it.name} onChange={e=>upItem(i,"name",e.target.value)} placeholder="Tên thiết bị"/>
                <input className="fi" type="number" value={it.qty} onChange={e=>upItem(i,"qty",e.target.value)} min={1} style={{textAlign:"center"}}/>
                <input className="fi" type="number" value={it.price} onChange={e=>upItem(i,"price",e.target.value)} placeholder="Đơn giá (₫)"/>
                <button onClick={()=>setItems(p=>p.filter((_,idx)=>idx!==i))} style={{background:"none",border:"none",cursor:"pointer",color:"var(--red)",fontSize:14}}>×</button>
              </div>
            ))}
          </div>
          {total>0&&<div style={{background:"var(--s2)",borderRadius:6,padding:"7px 11px",marginBottom:9,display:"flex",justifyContent:"space-between",border:"1px solid var(--b1)"}}><span style={{fontSize:11,color:"var(--text2)"}}>Tổng dự kiến</span><span style={{fontWeight:700,fontFamily:"var(--mono)"}}>{fmtVND(total)}</span></div>}
          <div className="fg"><label className="flbl">Ghi chú</label><textarea className="fta" value={note} onChange={e=>setNote(e.target.value)} placeholder="Lý do, yêu cầu kỹ thuật..."/></div>
        </Modal>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ASSIGN + EMPLOYEES — TABLE
// ═══════════════════════════════════════════════════════════════════════════
function AssignPage({employees,assets,setAssets,showAssignModal,setShowAssignModal}){
  const [expanded,setExpanded]=useState(null);
  const [showPrint,setShowPrint]=useState(null);
  const rows=employees.map(e=>({...e,myAssets:assets.filter(a=>a.emp===e.id)})).filter(e=>e.myAssets.length>0);
  return(
    <div>
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:12}}>
        <button className="btn btn-primary" onClick={()=>setShowAssignModal(true)}>+ Cấp phát tài sản</button>
      </div>
      <div className="tbl-card">
        <div className="tbl-top"><span className="tbl-title">Danh sách cấp phát</span><span className="tbl-count">{rows.length} nhân viên</span></div>
        <div className="tbl-wrap">
          <table>
            <thead><tr><th style={{width:30}}></th><th>Nhân viên</th><th>Phòng ban</th><th>Số tài sản</th><th>Tổng giá trị</th><th>Thiết bị</th><th></th></tr></thead>
            <tbody>
              {rows.map(e=>{
                const isOpen=expanded===e.id;
                const total=e.myAssets.reduce((s,a)=>s+(a.price||0),0);
                return(
                  <>
                    <tr key={e.id} className={`data-row ${isOpen?"expanded":""}`} onClick={()=>setExpanded(isOpen?null:e.id)}>
                      <td><span className={`row-chev ${isOpen?"open":""}`}>▶</span></td>
                      <td><div style={{display:"flex",alignItems:"center",gap:7}}>
                        <div style={{width:28,height:28,borderRadius:"50%",background:"linear-gradient(135deg,var(--accent),#6C63FF)",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,color:"#fff",fontSize:9}}>{e.av}</div>
                        <div><div style={{fontSize:11.5,fontWeight:600}}>{e.name}</div><div style={{fontSize:9.5,color:"var(--text3)"}}>{e.pos}</div></div>
                      </div></td>
                      <td style={{fontSize:11,color:"var(--text2)"}}>{e.dept}</td>
                      <td><span style={{fontFamily:"var(--mono)",fontSize:12,fontWeight:700,color:"var(--accent)"}}>{e.myAssets.length}</span></td>
                      <td style={{fontFamily:"var(--mono)",fontSize:10.5,fontWeight:600}}>{fmtVND(total)}</td>
                      <td><div style={{display:"flex",gap:3,flexWrap:"wrap"}}>{e.myAssets.slice(0,3).map(a=><span key={a.id} style={{fontSize:9.5,padding:"1px 5px",background:"var(--s3)",borderRadius:4,color:"var(--text2)"}}>{catIcon(a.cat)} {a.name}</span>)}{e.myAssets.length>3&&<span style={{fontSize:9.5,color:"var(--text3)"}}>+{e.myAssets.length-3}</span>}</div></td>
                      <td onClick={ev=>ev.stopPropagation()}><button className="btn btn-xs btn-secondary" onClick={()=>setShowPrint({emp:e,assets:e.myAssets})}>🖨️ In phiếu</button></td>
                    </tr>
                    {isOpen&&(
                      <tr key={e.id+"-exp"} className="expand-row">
                        <td colSpan={7}>
                          <div className="expand-inner">
                            <table style={{background:"transparent"}}>
                              <thead><tr><th style={{background:"var(--s3)"}}>Tên thiết bị</th><th style={{background:"var(--s3)"}}>Loại</th><th style={{background:"var(--s3)"}}>Serial</th><th style={{background:"var(--s3)"}}>Ngày cấp</th><th style={{background:"var(--s3)"}}>Giá trị</th><th style={{background:"var(--s3)"}}>Tình trạng</th></tr></thead>
                              <tbody>{e.myAssets.map(a=>(
                                <tr key={a.id}><td><div style={{display:"flex",alignItems:"center",gap:6}}><span style={{fontSize:12}}>{catIcon(a.cat)}</span><div style={{fontSize:11,fontWeight:600}}>{a.name}</div></div></td><td style={{fontSize:10,color:"var(--text2)"}}>{a.cat}</td><td><span className="mono">{a.serial}</span></td><td style={{fontSize:10.5,color:"var(--text2)"}}>{fmtDate(a.bought)}</td><td style={{fontFamily:"var(--mono)",fontSize:10.5}}>{fmtVND(a.price)}</td><td><span style={{fontSize:10,padding:"1px 6px",background:"rgba(16,185,129,.1)",color:"var(--green)",borderRadius:4}}>Tốt</span></td></tr>
                              ))}</tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
              {rows.length===0&&<tr><td colSpan={7}><div className="empty"><div className="ei">📋</div><div style={{fontSize:12,fontWeight:600}}>Chưa có cấp phát nào</div></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {showAssignModal&&<AssignModal employees={employees} assets={assets} onClose={()=>setShowAssignModal(false)} onDone={(empId,ids)=>setAssets(p=>p.map(a=>ids.includes(a.id)?{...a,status:"assigned",emp:empId}:a))}/>}
      {showPrint&&<PrintModal employee={showPrint.emp} assets={showPrint.assets} itName="Phòng IT" itDept="IT" senderName="Phòng Nhân sự" senderDept="Nhân sự" onClose={()=>setShowPrint(null)}/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CREDENTIAL VAULT — TABLE WITH EXPANDABLE ROW
// ═══════════════════════════════════════════════════════════════════════════
function FieldRevealRow({field,onCopy}){
  const [rev,setRev]=useState(false);
  const [cp,setCp]=useState(false);
  const copy=()=>{navigator.clipboard.writeText(field.value).catch(()=>{});setCp(true);onCopy&&onCopy(field.label);setTimeout(()=>setCp(false),1400);};
  return(
    <div className="frow">
      <div className="fl">{field.label}</div>
      <div className="fv" style={{overflow:"hidden"}}>
        {field.secret&&!rev
          ?<span style={{letterSpacing:3,fontSize:13,color:"var(--text3)"}}>{("●").repeat(Math.min(field.value?.length||10,16))}</span>
          :<span style={{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",display:"block",width:"100%",fontSize:field.type==="textarea"?10:undefined,color:field.type==="textarea"?"var(--text2)":undefined}}>{field.value}</span>}
      </div>
      <div className="fa">
        {field.secret&&<button className="ib" onClick={()=>setRev(r=>!r)}>{rev?"🙈":"👁"}</button>}
        <button className={`ib ${cp?"ok":""}`} onClick={copy}>{cp?"✓":"📋"}</button>
      </div>
    </div>
  );
}

function CredFormModal({initial,employees,assets,onClose,onSave}){
  const isEdit=!!initial;
  const [step,setStep]=useState(isEdit?2:1);
  const [catId,setCatId]=useState(initial?.cat||"");
  const [name,setName]=useState(initial?.name||"");
  const [desc,setDesc]=useState(initial?.desc||"");
  const [tags,setTags]=useState(initial?.tags?.join(", ")||"");
  const [expiry,setExpiry]=useState(initial?.expiry||"");
  const [linkedA,setLinkedA]=useState(initial?.linkedAsset||"");
  const [linkedE,setLinkedE]=useState(initial?.linkedEmp||"");
  const [fields,setFields]=useState(initial?.fields?initial.fields.map((f,i)=>({...f,_id:i})):[]);
  const [genP,setGenP]=useState("");
  const [showGen,setShowGen]=useState(false);
  const applyTpl=cid=>{setCatId(cid);setFields((CRED_TEMPLATES[cid]||[]).map((f,i)=>({...f,_id:i})));setStep(2);};
  const addField=()=>setFields(p=>[...p,{_id:Date.now(),type:"text",label:"",secret:false,value:""}]);
  const rmField=id=>setFields(p=>p.filter(f=>f._id!==id));
  const upField=(id,k,v)=>setFields(p=>p.map(f=>f._id===id?{...f,[k]:v}:f));
  useEffect(()=>{if(showGen)setGenP(genPass());},[showGen]);
  const pwF=fields.filter(f=>f.type==="password"&&f.value);
  const str=pwF.length?Math.round(pwF.reduce((s,f)=>s+calcStr(f.value),0)/pwF.length):0;
  const doSave=()=>{
    onSave({id:initial?.id||`CR${Date.now()}`,cat:catId,name,desc,tags:tags.split(",").map(t=>t.trim()).filter(Boolean),expiry:expiry||null,fields:fields.map((f,i)=>({id:`f${i+1}`,type:f.type,label:f.label,value:f.value,secret:f.secret||f.type==="password"})),linkedAsset:linkedA||null,linkedEmp:linkedE||null,createdAt:initial?.createdAt||new Date().toISOString().slice(0,10),updatedAt:new Date().toISOString().slice(0,10),by:"IT Admin",strength:str||initial?.strength||0});
    onClose();
  };
  return(
    <Modal title={isEdit?"Chỉnh sửa":"Thêm credential mới"} size="lg" onClose={onClose}
      footer={<>{step===2&&!isEdit&&<button className="btn btn-ghost" onClick={()=>setStep(1)}>← Đổi loại</button>}<button className="btn btn-ghost" onClick={onClose}>Hủy</button>{step===2&&<button className="btn btn-primary" disabled={!name||!catId} onClick={doSave}>{isEdit?"💾 Lưu":"✅ Tạo"}</button>}</>}>
      {step===1&&!isEdit&&(
        <div><div style={{fontSize:11,color:"var(--text2)",marginBottom:10}}>Chọn loại credential:</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
            {CRED_CATS.map(cat=>(
              <div key={cat.id} onClick={()=>applyTpl(cat.id)} style={{padding:"9px 7px",borderRadius:8,border:`1px solid ${catId===cat.id?"var(--accent)":"var(--b1)"}`,background:catId===cat.id?"rgba(79,142,247,.07)":"var(--s2)",cursor:"pointer",textAlign:"center",transition:"all .1s"}}>
                <div style={{fontSize:18,marginBottom:3}}>{cat.icon}</div>
                <div style={{fontSize:9.5,fontWeight:600,color:"var(--text2)"}}>{cat.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {step===2&&(
        <div>
          <div className="g2" style={{marginBottom:0}}>
            <div className="fg"><label className="flbl">Tên<span className="req">*</span></label><input className="fi" value={name} onChange={e=>setName(e.target.value)} placeholder="VD: Production Server #1"/></div>
            <div className="fg"><label className="flbl">Loại</label><select className="fsl" value={catId} onChange={e=>applyTpl(e.target.value)}>{CRED_CATS.map(c=><option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}</select></div>
          </div>
          <div className="fg"><label className="flbl">Mô tả</label><input className="fi" value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Mô tả ngắn..."/></div>
          <div className="g3" style={{marginBottom:0}}>
            <div className="fg"><label className="flbl">Tags</label><input className="fi" value={tags} onChange={e=>setTags(e.target.value)} placeholder="tag1, tag2"/></div>
            <div className="fg"><label className="flbl">Hết hạn</label><input className="fi" type="date" value={expiry} onChange={e=>setExpiry(e.target.value)}/></div>
            <div className="fg"><label className="flbl">Liên kết tài sản</label><select className="fsl" value={linkedA} onChange={e=>setLinkedA(e.target.value)}><option value="">-- Không --</option>{assets.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          </div>
          <div className="fg"><label className="flbl">Liên kết nhân viên</label><select className="fsl" value={linkedE} onChange={e=>setLinkedE(e.target.value)}><option value="">-- Không --</option>{employees.map(e=><option key={e.id} value={e.id}>{e.name} — {e.dept}</option>)}</select></div>
          <hr className="hr"/>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:7}}>
            <div style={{fontSize:9.5,fontWeight:700,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".8px"}}>🔑 Fields</div>
            <div style={{display:"flex",gap:5"}}><button className="btn btn-xs btn-secondary" onClick={()=>setShowGen(s=>!s)}>🎲 Tạo pass</button><button className="btn btn-xs btn-secondary" onClick={addField}>+ Field</button></div>
          </div>
          {showGen&&(
            <div style={{background:"var(--s3)",border:"1px solid var(--b2)",borderRadius:7,padding:9,marginBottom:9}}>
              <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:5}}><div style={{flex:1,padding:"5px 9px",background:"var(--s2)",borderRadius:6,fontFamily:"var(--mono)",fontSize:10.5,color:"var(--text)",border:"1px solid var(--b2)",wordBreak:"break-all"}}>{genP}</div><button className="btn btn-xs btn-secondary" onClick={()=>setGenP(genPass())}>🔄</button><button className="btn btn-xs btn-primary" onClick={()=>navigator.clipboard.writeText(genP).catch(()=>{})}>📋</button></div>
              {genP&&<div style={{display:"flex",alignItems:"center",gap:7"}}><div style={{flex:1,height:3,background:"var(--b2)",borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",width:`${calcStr(genP)}%`,background:sColor(calcStr(genP)),borderRadius:2}}/></div><span style={{fontSize:9,fontWeight:700,color:sColor(calcStr(genP))}}>{sLabel(calcStr(genP))}</span></div>}
            </div>
          )}
          {fields.map(f=>(
            <div key={f._id} style={{display:"grid",gridTemplateColumns:"110px 1fr 80px 20px",gap:5,marginBottom:5}}>
              <input className="fi" value={f.label} onChange={e=>upField(f._id,"label",e.target.value)} placeholder="Nhãn" style={{fontSize:11}}/>
              <input className="fi" value={f.value} onChange={e=>upField(f._id,"value",e.target.value)} placeholder="Giá trị" style={{fontFamily:f.type==="password"?"var(--mono)":undefined,fontSize:11}}/>
              <select className="fsl" value={f.type} onChange={e=>upField(f._id,"type",e.target.value)} style={{fontSize:11}}>{[["text","Text"],["password","Pass"],["textarea","Textarea"],["url","URL"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
              <button onClick={()=>rmField(f._id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--red)",fontSize:14}}>×</button>
            </div>
          ))}
          {str>0&&<div style={{display:"flex",alignItems:"center",gap:7,marginTop:6}}><span style={{fontSize:10,color:"var(--text3)"}}>Sức mạnh:</span><div style={{flex:1,height:3,background:"var(--b2)",borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",width:`${str}%`,background:sColor(str)}}/></div><span style={{fontSize:9.5,fontWeight:700,color:sColor(str)}}>{str}% · {sLabel(str)}</span></div>}
        </div>
      )}
    </Modal>
  );
}

function VaultPage({creds,setCreds,employees,assets}){
  const [filter,setFilter]=useState("all");
  const [search,setSearch]=useState("");
  const [expanded,setExpanded]=useState(null);
  const [showCreate,setShowCreate]=useState(false);
  const [editCred,setEditCred]=useState(null);
  const [toast,setToast]=useState(null);
  const {sort,onSort,sortFn}=useSort({key:"name",dir:"asc"});

  const filtered=sortFn(
    creds.filter(c=>(filter==="all"||c.cat===filter)&&[c.name,c.desc,...(c.tags||[])].join(" ").toLowerCase().includes(search.toLowerCase())),
    (c,k)=>({name:c.name,strength:c.strength,updatedAt:c.updatedAt}[k])
  );

  const handleSave=cred=>{
    if(editCred){setCreds(p=>p.map(c=>c.id===cred.id?cred:c));setToast("Đã cập nhật");}
    else{setCreds(p=>[...p,cred]);setToast("Đã thêm mới");}
    setEditCred(null);
  };
  const handleDel=id=>{setCreds(p=>p.filter(c=>c.id!==id));setExpanded(null);setToast("Đã xóa");};

  const catCounts={};CRED_CATS.forEach(c=>{catCounts[c.id]=creds.filter(cr=>cr.cat===c.id).length;});

  return(
    <div>
      <div style={{display:"flex",gap:8,marginBottom:12,alignItems:"center",flexWrap:"wrap"}}>
        <div className="fbar">
          <button className={`fchip ol ${filter==="all"?"on":""}`} onClick={()=>setFilter("all")}>All {creds.length}</button>
          {CRED_CATS.filter(c=>catCounts[c.id]>0).map(cat=>(
            <button key={cat.id} className={`fchip ol ${filter===cat.id?"on":""}`} onClick={()=>setFilter(cat.id)}>{cat.icon} {cat.label} <span style={{fontFamily:"var(--mono)",fontSize:9,opacity:.6}}>{catCounts[cat.id]}</span></button>
          ))}
        </div>
        <div style={{marginLeft:"auto",display:"flex",gap:7}}>
          <div className="search"><span style={{color:"var(--text3)"}}>🔍</span><input placeholder="Tìm credential..." value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button onClick={()=>setSearch("")} style={{background:"none",border:"none",cursor:"pointer",color:"var(--text3)"}}>×</button>}</div>
          <button className="btn btn-primary" onClick={()=>setShowCreate(true)}>+ Thêm</button>
        </div>
      </div>

      <div className="tbl-card">
        <div className="tbl-top"><span className="tbl-title">Credential Vault</span><span className="tbl-count">{filtered.length}</span></div>
        <div className="tbl-wrap">
          <table>
            <thead><tr>
              <th style={{width:30}}></th>
              <Th label="Tên"        sortKey="name"      sort={sort} onSort={onSort}/>
              <th>Loại</th>
              <th>Mô tả</th>
              <th>Tags</th>
              <Th label="Sức mạnh"   sortKey="strength"  sort={sort} onSort={onSort}/>
              <th>Hết hạn</th>
              <Th label="Cập nhật"   sortKey="updatedAt" sort={sort} onSort={onSort}/>
              <th>Liên kết</th>
              <th></th>
            </tr></thead>
            <tbody>
              {filtered.map(c=>{
                const cat=getCat(c.cat);
                const isOpen=expanded===c.id;
                const expD=isExp(c.expiry), expW=isSoon(c.expiry);
                return(
                  <>
                    <tr key={c.id} className={`data-row ${isOpen?"expanded":""}`} onClick={()=>setExpanded(isOpen?null:c.id)}>
                      <td><span className={`row-chev ${isOpen?"open":""}`}>▶</span></td>
                      <td><div style={{display:"flex",alignItems:"center",gap:7}}>
                        <div style={{width:28,height:28,borderRadius:7,background:`${cat.color}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,flexShrink:0}}>{cat.icon}</div>
                        <div style={{fontSize:11.5,fontWeight:600}}>{c.name}</div>
                      </div></td>
                      <td><span className="cat-badge" style={{background:`${cat.color}15`,color:cat.color,fontSize:9.5}}>{cat.label}</span></td>
                      <td style={{fontSize:10.5,color:"var(--text2)",maxWidth:160,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.desc}</td>
                      <td><div style={{display:"flex",gap:3,flexWrap:"wrap"}}>{(c.tags||[]).slice(0,3).map(t=><span key={t} className="tag">{t}</span>)}</div></td>
                      <td>
                        <div style={{display:"flex",alignItems:"center",gap:5}}>
                          <div style={{width:44,height:3,background:"var(--b2)",borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",width:`${c.strength}%`,background:sColor(c.strength),borderRadius:2}}/></div>
                          <span style={{fontFamily:"var(--mono)",fontSize:9.5,color:sColor(c.strength),fontWeight:600}}>{c.strength}%</span>
                        </div>
                      </td>
                      <td style={{fontSize:10.5,fontFamily:"var(--mono)",color:expD?"var(--red)":expW?"var(--yellow)":"var(--text3)"}}>
                        {c.expiry?<span>{expD&&"🔴 "}{expW&&!expD&&"⚠ "}{fmtDate(c.expiry)}</span>:<span style={{color:"var(--text3)"}}>—</span>}
                      </td>
                      <td style={{fontSize:10.5,color:"var(--text3)",fontFamily:"var(--mono)"}}>{fmtDate(c.updatedAt)}</td>
                      <td>
                        {c.linkedAsset&&<span style={{fontSize:9.5,padding:"1px 5px",background:"var(--s3)",borderRadius:4,color:"var(--text2)",marginRight:3}}>💻 {getAst(assets,c.linkedAsset)?.name}</span>}
                        {c.linkedEmp&&<span style={{fontSize:9.5,padding:"1px 5px",background:"var(--s3)",borderRadius:4,color:"var(--text2)"}}>{getEmp(employees,c.linkedEmp)?.name}</span>}
                      </td>
                      <td onClick={ev=>ev.stopPropagation()}>
                        <div style={{display:"flex",gap:4}}>
                          <button className="btn btn-xs btn-ghost" onClick={()=>setEditCred(c)}>✏️</button>
                          <button className="btn btn-xs btn-danger" onClick={()=>handleDel(c.id)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                    {isOpen&&(
                      <tr key={c.id+"-exp"} className="expand-row">
                        <td colSpan={10}>
                          <div className="expand-inner">
                            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                              {/* Fields */}
                              <div>
                                <div style={{fontSize:9,fontWeight:700,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".8px",marginBottom:7}}>🔑 Thông tin đăng nhập</div>
                                {c.fields.map(f=><FieldRevealRow key={f.id} field={f} onCopy={l=>setToast(`Đã copy: ${l}`)}/>)}
                              </div>
                              {/* Meta */}
                              <div>
                                <div style={{fontSize:9,fontWeight:700,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".8px",marginBottom:7}}>ℹ️ Thông tin quản lý</div>
                                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:8}}>
                                  {[["Tạo lúc",fmtDate(c.createdAt)],["Cập nhật",fmtDate(c.updatedAt)],["Người tạo",c.by],["Sức mạnh",`${c.strength}% — ${sLabel(c.strength)}`]].map(([l,v])=>(
                                    <div key={l} style={{padding:"6px 9px",background:"var(--s2)",borderRadius:6,border:"1px solid var(--b1)"}}>
                                      <div style={{fontSize:8.5,color:"var(--text3)",textTransform:"uppercase",fontWeight:600,marginBottom:2}}>{l}</div>
                                      <div style={{fontSize:11,fontWeight:500,color:l==="Sức mạnh"?sColor(c.strength):undefined}}>{v}</div>
                                    </div>
                                  ))}
                                </div>
                                {(c.tags||[]).length>0&&<div style={{marginBottom:7}}><div style={{fontSize:9,fontWeight:700,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".8px",marginBottom:5}}>Tags</div><div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{c.tags.map(t=><span key={t} className="tag">{t}</span>)}</div></div>}
                                {(c.linkedAsset||c.linkedEmp)&&<div><div style={{fontSize:9,fontWeight:700,color:"var(--text3)",textTransform:"uppercase",letterSpacing:".8px",marginBottom:5}}>Liên kết</div>
                                  {c.linkedAsset&&getAst(assets,c.linkedAsset)&&<div style={{display:"flex",alignItems:"center",gap:7,padding:"6px 9px",background:"var(--s2)",borderRadius:6,border:"1px solid var(--b1)",marginBottom:4}}><span style={{fontSize:13}}>💻</span><div><div style={{fontSize:10.5,fontWeight:600}}>{getAst(assets,c.linkedAsset).name}</div><div style={{fontSize:9.5,color:"var(--text3)"}}>{getAst(assets,c.linkedAsset).serial}</div></div></div>}
                                  {c.linkedEmp&&getEmp(employees,c.linkedEmp)&&<div style={{display:"flex",alignItems:"center",gap:7,padding:"6px 9px",background:"var(--s2)",borderRadius:6,border:"1px solid var(--b1)"}}><div style={{width:22,height:22,borderRadius:"50%",background:"linear-gradient(135deg,var(--accent),#6C63FF)",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,color:"#fff",fontSize:8}}>{getEmp(employees,c.linkedEmp).av}</div><div style={{fontSize:10.5,fontWeight:600}}>{getEmp(employees,c.linkedEmp).name}</div></div>}
                                </div>}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
              {filtered.length===0&&<tr><td colSpan={10}><div className="empty"><div className="ei">🔐</div><div style={{fontSize:12,fontWeight:600}}>Không có kết quả</div></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {(showCreate||editCred)&&<CredFormModal initial={editCred} employees={employees} assets={assets} onClose={()=>{setShowCreate(false);setEditCred(null);}} onSave={handleSave}/>}
      {toast&&<Toast msg={toast} onDone={()=>setToast(null)}/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// IMPORT PAGE
// ═══════════════════════════════════════════════════════════════════════════
function parseCSVLine(line){const r=[];let c="",q=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(q&&line[i+1]==='"'){c+='"';i++;}else q=!q;}else if(ch===","&&!q){r.push(c.trim());c="";}else c+=ch;}r.push(c.trim());return r;}
function rowToImportCred(row,colMap){
  const g=k=>(row[colMap[k]]||"").toString().trim();
  const errs=[],category=g("category").toLowerCase(),name=g("name");
  if(!name)errs.push("Thiếu 'name'");
  if(!category)errs.push("Thiếu 'category'");
  else if(!CRED_CATS.map(c=>c.id).includes(category))errs.push(`category sai: "${category}"`);
  const fields=[];
  for(let i=1;i<=6;i++){const lbl=g(`field${i}_label`),val=g(`field${i}_value`),sec=g(`field${i}_secret`).toUpperCase()==="TRUE";if(lbl&&val)fields.push({id:`f${i}`,type:sec?"password":"text",label:lbl,value:val,secret:sec});}
  const tags=g("tags")?g("tags").split(/[;,]/).map(t=>t.trim()).filter(Boolean):[];
  const pwF=fields.find(f=>f.secret&&f.value);
  return{id:`IMP_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,cat:category,name,desc:g("description"),tags,expiry:g("expiry_date")||null,linkedAsset:g("linked_asset_serial")||null,linkedEmp:g("linked_employee_email")||null,fields,strength:pwF?calcStr(pwF.value):0,createdAt:new Date().toISOString().slice(0,10),updatedAt:new Date().toISOString().slice(0,10),by:"Import",_errors:errs,_valid:errs.length===0&&name&&CRED_CATS.map(c=>c.id).includes(category)};
}
function parseCSVImport(text){
  const lines=text.split(/\r?\n/).filter(l=>l.trim());
  if(lines.length<2)return{rows:[],error:"Thiếu dữ liệu"};
  const headers=parseCSVLine(lines[0]).map(h=>h.toLowerCase().replace(/\s*\*/g,"").replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,""));
  const colMap={};headers.forEach((h,i)=>{colMap[h]=i;});
  if(!("name" in colMap))return{rows:[],error:"Không tìm thấy cột 'name'"};
  return{rows:lines.slice(1).filter(l=>l.trim()).map(l=>rowToImportCred(parseCSVLine(l),colMap))};
}
function parseJSONImport(text){
  let data;try{data=JSON.parse(text);}catch{return{rows:[],error:"JSON không hợp lệ"};}
  const arr=Array.isArray(data)?data:data.credentials||data.data||[];
  const rows=arr.map(obj=>{
    const colMap={},row=[];
    ["category","name","description","tags","expiry_date","linked_asset_serial","linked_employee_email","field1_label","field1_value","field1_secret","field2_label","field2_value","field2_secret","field3_label","field3_value","field3_secret","field4_label","field4_value","field4_secret","field5_label","field5_value","field5_secret","field6_label","field6_value","field6_secret"].forEach((k,i)=>{colMap[k]=i;row[i]=Array.isArray(obj[k])?obj[k].join(";"):(obj[k]||"");});
    if(obj.fields&&Array.isArray(obj.fields)){const c=rowToImportCred(row,colMap);c.fields=obj.fields.map((f,i)=>({id:`f${i+1}`,...f}));c.cat=obj.cat||obj.category||c.cat;c.name=obj.name||c.name;c._valid=!!c.name&&CRED_CATS.map(x=>x.id).includes(c.cat);c._errors=c._valid?[]:["Thiếu name/category"];return c;}
    return rowToImportCred(row,colMap);
  });
  return{rows};
}
async function parseExcelImport(file){
  return new Promise(resolve=>{
    const r=new FileReader();
    r.onload=e=>{
      try{
        const X=window.XLSX;if(!X){resolve({rows:[],error:"SheetJS chưa tải"});return;}
        const wb=X.read(e.target.result,{type:"binary"});
        const sn=wb.SheetNames.includes("Credentials")?"Credentials":wb.SheetNames[0];
        const json=X.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:""});
        let hi=-1;
        for(let i=0;i<Math.min(json.length,10);i++){const row=json[i].map(c=>String(c).toLowerCase().trim());if(row.includes("category")||row.includes("name *")||row.includes("name")){hi=i;break;}}
        if(hi===-1){resolve({rows:[],error:"Không tìm thấy header row"});return;}
        const headers=json[hi].map(h=>String(h).toLowerCase().trim().replace(/\s*\*/g,"").replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,""));
        const colMap={};headers.forEach((h,i)=>{colMap[h]=i;});
        resolve({rows:json.slice(hi+1).filter(r=>r.some(c=>c!=="")).map(r=>rowToImportCred(r.map(c=>String(c)),colMap)),sheetName:sn});
      }catch(err){resolve({rows:[],error:`Lỗi Excel: ${err.message}`});}
    };
    r.readAsBinaryString(file);
  });
}
function dlCSV(){
  const h="category,name,description,tags,expiry_date,linked_asset_serial,linked_employee_email,field1_label,field1_value,field1_secret,field2_label,field2_value,field2_secret,field3_label,field3_value,field3_secret";
  const rows=["server,Production Server #1,Ubuntu 22.04,production;ubuntu,2026-01-10,,,IP / Host,103.82.xx.xx,FALSE,Username,ubuntu,FALSE,Password,Sup3rS3cur3!@#,TRUE","cloud,AWS Production,Amazon Web Services,aws;cloud,,,,Account ID,123456789012,FALSE,Root Email,aws@company.com,FALSE,Root Password,AwsR00t!,TRUE","device,MacBook Pro - An,MBP 14 M3,macbook,,,an.nv@company.com,Serial,C02ZK1ABMD6T,FALSE,Login Pass,An@2024!mbp,TRUE,Apple ID,an.nv@company.com,FALSE"];
  const blob=new Blob(["\uFEFF",[h,...rows].join("\n")],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="credential_template.csv";a.click();URL.revokeObjectURL(url);
}
function dlJSON(){
  const s=[{category:"server",name:"Production Server #1",tags:["production"],field1_label:"IP",field1_value:"103.82.x.x",field1_secret:"FALSE",field2_label:"Password",field2_value:"Sup3rS3cur3!",field2_secret:"TRUE"},{category:"cloud",name:"AWS Production",tags:["aws"],field1_label:"Account ID",field1_value:"123456789012",field1_secret:"FALSE",field2_label:"Root Password",field2_value:"AwsR00t!2024",field2_secret:"TRUE"}];
  const blob=new Blob([JSON.stringify(s,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="credential_template.json";a.click();URL.revokeObjectURL(url);
}

function ImportPage({setCreds}){
  const [step,setStep]=useState(1);
  const [rows,setRows]=useState([]);
  const [sel,setSel]=useState(new Set());
  const [drag,setDrag]=useState(false);
  const [loading,setLoading]=useState(false);
  const [err,setErr]=useState("");
  const [fname,setFname]=useState("");
  const [result,setResult]=useState(null);
  const [pasteText,setPasteText]=useState(""); const [pasteFmt,setPasteFmt]=useState("csv"); const [showPaste,setShowPaste]=useState(false);
  const [toast,setToast]=useState(null);
  const fileRef=useRef();
  useEffect(()=>{if(!window.XLSX&&!window._xlsxLoading){window._xlsxLoading=true;const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";document.head.appendChild(s);}},[]);

  const handleResult=({rows:parsed,error,sheetName})=>{
    setErr("");if(error){setErr(error);return;}if(!parsed?.length){setErr("Không có dữ liệu.");return;}
    setRows(parsed);setSel(new Set(parsed.filter(r=>r._valid).map(r=>r.id)));setStep(2);
    if(sheetName)setToast(`Sheet "${sheetName}" — ${parsed.length} dòng`);
  };
  const handleFile=async file=>{
    if(!file)return;setLoading(true);setFname(file.name);
    const ext=file.name.split(".").pop().toLowerCase();
    if(ext==="csv"||ext==="txt")handleResult(parseCSVImport(await file.text()));
    else if(ext==="json")handleResult(parseJSONImport(await file.text()));
    else if(ext==="xlsx"||ext==="xls")handleResult(await parseExcelImport(file));
    else setErr(`Không hỗ trợ .${ext}`);
    setLoading(false);
  };
  const validSel=rows.filter(r=>r._valid&&sel.has(r.id)).length;
  const doImport=()=>{
    const toImp=rows.filter(r=>sel.has(r.id)).map(({_valid,_errors,...c})=>c);
    setCreds(p=>[...p,...toImp]);
    const byCat={};toImp.forEach(r=>{byCat[r.cat]=(byCat[r.cat]||0)+1;});
    setResult({count:toImp.length,byCat});setStep(3);
  };
  const reset=()=>{setStep(1);setRows([]);setSel(new Set());setFname("");setErr("");setResult(null);setShowPaste(false);setPasteText("");};

  return(
    <div>
      <div className="tbl-card card-p">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <div><div className="tbl-title" style={{fontSize:13.5}}>📥 Import Credentials</div><div style={{fontSize:10,color:"var(--text3)",marginTop:2}}>Hỗ trợ Excel .xlsx · CSV · JSON</div></div>
          {step>1&&step<3&&<button className="btn btn-ghost btn-sm" onClick={reset}>← Làm lại</button>}
        </div>
        <Steps cur={step} labels={["Tải file","Kiểm tra","Hoàn thành"]}/>

        {step===1&&(
          <div>
            <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".7px",color:"var(--text3)",marginBottom:8}}>📋 File mẫu</div>
            <div className="tpl-grid">
              {[["📊","Excel (.xlsx)","Có dropdown validation, hướng dẫn, 8 dòng mẫu","var(--green)",()=>setToast("File Excel mẫu — xem đính kèm trong chat!")],["📄","CSV (.csv)","Mở được bằng Google Sheets","var(--accent)",dlCSV],["{  }","JSON (.json)","Cho developer, tích hợp API","#8B5CF6",dlJSON]].map(([ic,nm,dc,cl,fn])=>(
                <div key={nm} className="tpl-item" onClick={fn}>
                  <div style={{fontSize:18,flexShrink:0}}>{ic}</div>
                  <div><div style={{fontSize:11,fontWeight:700}}>{nm}</div><div style={{fontSize:10,color:"var(--text2)",marginTop:1}}>{dc}</div><span style={{fontSize:9,fontWeight:700,padding:"1px 6px",borderRadius:4,background:`${cl}18`,color:cl,border:`1px solid ${cl}30`,display:"inline-block",marginTop:4}}>DOWNLOAD</span></div>
                </div>
              ))}
            </div>
            <div className={`drop-z ${drag?"drag":""}`}
              onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)}
              onDrop={e=>{e.preventDefault();setDrag(false);const f=e.dataTransfer.files[0];if(f)handleFile(f);}}
              onClick={()=>fileRef.current?.click()}>
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv,.json,.txt" onChange={e=>e.target.files[0]&&handleFile(e.target.files[0])} onClick={e=>e.stopPropagation()}/>
              {loading?<div><div style={{fontSize:30,marginBottom:8}}>⏳</div><div style={{fontWeight:700,fontSize:13}}>Đang đọc file...</div></div>:<>
                <div style={{fontSize:32,marginBottom:8}}>📂</div>
                <div style={{fontFamily:"var(--display)",fontSize:14,fontWeight:700,marginBottom:4}}>Kéo thả file vào đây</div>
                <div style={{fontSize:11,color:"var(--text2)"}}>hoặc click để chọn từ máy tính</div>
                <div style={{display:"flex",justifyContent:"center",gap:6,marginTop:10}}>
                  {[["📊 .xlsx","var(--green)"],["📄 .csv","var(--accent)"],["{} .json","#8B5CF6"]].map(([l,c])=><span key={l} style={{padding:"3px 10px",borderRadius:20,fontSize:9.5,fontWeight:700,color:c,borderColor:c+"50",background:c+"12",border:"1px solid"}}>{l}</span>)}
                </div>
              </>}
            </div>
            {err&&<div className="alert alert-err" style={{marginTop:9}}>❌ {err}</div>}
            <div style={{marginTop:9}}>
              <button className="btn btn-ghost btn-sm" onClick={()=>setShowPaste(s=>!s)}>{showPaste?"▲ Ẩn":"▼ Dán dữ liệu trực tiếp (CSV / JSON)"}</button>
              {showPaste&&(
                <div style={{marginTop:9}}>
                  <div style={{display:"flex",gap:5,marginBottom:6}}>{[["csv","CSV"],["json","JSON"]].map(([v,l])=><button key={v} className={`fchip ol ${pasteFmt===v?"on":""}`} onClick={()=>setPasteFmt(v)}>{l}</button>)}</div>
                  <textarea value={pasteText} onChange={e=>setPasteText(e.target.value)} placeholder={pasteFmt==="csv"?"category,name,...\nserver,My Server,...":"[{\"category\":\"server\",...}]"} style={{width:"100%",height:110,background:"var(--s2)",border:"1px solid var(--b2)",borderRadius:"var(--r)",color:"var(--text)",fontFamily:"var(--mono)",fontSize:10.5,padding:"8px 10px",outline:"none",resize:"vertical"}}/>
                  <button className="btn btn-primary btn-sm" style={{marginTop:5}} disabled={!pasteText.trim()} onClick={()=>handleResult(pasteFmt==="csv"?parseCSVImport(pasteText):parseJSONImport(pasteText))}>🔍 Phân tích</button>
                </div>
              )}
            </div>
            <div style={{marginTop:12,padding:"10px 12px",background:"var(--s2)",borderRadius:"var(--r)",border:"1px solid var(--b1)"}}>
              <div style={{fontSize:9.5,fontWeight:700,color:"var(--text2)",marginBottom:6}}>📐 Cột bắt buộc</div>
              <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                {["category *","name *","description","tags (cách ;)","expiry_date","linked_asset_serial","linked_employee_email","field1_label","field1_value","field1_secret (TRUE/FALSE)","...đến field6"].map(c=>(
                  <span key={c} style={{fontSize:9,padding:"1px 6px",background:c.includes("*")?"rgba(79,142,247,.1)":"var(--s4)",color:c.includes("*")?"var(--accent)":"var(--text3)",border:`1px solid ${c.includes("*")?"rgba(79,142,247,.2)":"var(--b2)"}`,borderRadius:4}}>{c}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        {step===2&&(
          <div>
            {fname&&<div className="alert alert-info">📁 <strong>{fname}</strong> — {rows.length} dòng</div>}
            {rows.filter(r=>!r._valid).length>0&&<div className="alert alert-warn">⚠️ {rows.filter(r=>!r._valid).length} dòng lỗi sẽ bị bỏ qua</div>}
            <div style={{display:"flex",alignItems:"center",gap:12,padding:"9px 12px",background:"var(--s2)",borderRadius:"var(--r)",border:"1px solid var(--b1)",marginBottom:10}}>
              {[[rows.length,"Tổng","var(--text)"],[rows.filter(r=>r._valid).length,"Hợp lệ","var(--green)"],[rows.filter(r=>!r._valid).length,"Lỗi","var(--red)"],[validSel,"Sẽ import","var(--accent)"]].map(([n,l,c])=>(
                <div key={l} style={{display:"flex",alignItems:"center",gap:5}}>
                  <span style={{fontFamily:"var(--display)",fontSize:18,fontWeight:800,color:c}}>{n}</span>
                  <span style={{fontSize:10.5,color:"var(--text2)"}}>{l}</span>
                </div>
              ))}
              <div style={{marginLeft:"auto",display:"flex",gap:5}}>
                <button className="btn btn-xs btn-secondary" onClick={()=>setSel(new Set(rows.filter(r=>r._valid).map(r=>r.id)))}>Chọn tất cả</button>
                <button className="btn btn-xs btn-ghost" onClick={()=>setSel(new Set())}>Bỏ chọn</button>
              </div>
            </div>
            <div className="prev-tbl">
              <table>
                <thead><tr><th style={{width:28}}><div className={`row-chk ${rows.filter(r=>r._valid).every(r=>sel.has(r.id))?"on":""}`} onClick={()=>{const allOn=rows.filter(r=>r._valid).every(r=>sel.has(r.id));setSel(p=>{const n=new Set(p);rows.filter(r=>r._valid).forEach(r=>allOn?n.delete(r.id):n.add(r.id));return n;})}}/></th><th>#</th><th>Status</th><th>Loại</th><th>Tên</th><th>Fields</th><th>Sức mạnh</th><th>Tags</th></tr></thead>
                <tbody>{rows.map((row,i)=>{
                  const cat=getCat(row.cat);const isChk=sel.has(row.id);
                  return <tr key={row.id}>
                    <td><div className={`row-chk ${isChk?"on":""}`} onClick={()=>{if(!row._valid)return;setSel(p=>{const n=new Set(p);isChk?n.delete(row.id):n.add(row.id);return n;})}}>{isChk&&<span style={{color:"#fff",fontSize:8}}>✓</span>}</div></td>
                    <td style={{fontSize:9.5,color:"var(--text3)",fontFamily:"var(--mono)"}}>{i+1}</td>
                    <td>{row._valid?<span style={{color:"var(--green)",fontSize:12}}>✓</span>:<div><span style={{color:"var(--red)",fontSize:12}}>✕</span>{row._errors.map((e,ei)=><div key={ei} style={{fontSize:8.5,color:"var(--red)",background:"rgba(239,68,68,.07)",border:"1px solid rgba(239,68,68,.2)",borderRadius:3,padding:"1px 5px",display:"inline-block",marginTop:1}}>{e}</div>)}</div>}</td>
                    <td>{row.cat&&<span style={{display:"inline-flex",alignItems:"center",gap:3,padding:"1px 6px",borderRadius:5,background:`${cat.color}15`,color:cat.color,fontSize:9.5,fontWeight:600}}>{cat.icon} {cat.label}</span>}</td>
                    <td style={{fontWeight:600,fontSize:11,maxWidth:140,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{row.name||<span style={{color:"var(--red)",fontStyle:"italic"}}>Trống</span>}</td>
                    <td><div style={{display:"flex",gap:3,flexWrap:"wrap"}}>{row.fields.map(f=><span key={f.id} style={{fontSize:8.5,padding:"1px 4px",background:f.secret?"rgba(245,158,11,.1)":"var(--s4)",color:f.secret?"var(--yellow)":"var(--text3)",border:`1px solid ${f.secret?"rgba(245,158,11,.2)":"var(--b2)"}`,borderRadius:3}}>{f.secret?"🔒":""}{f.label}</span>)}</div></td>
                    <td>{row.strength>0&&<div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:36,height:3,background:"var(--b2)",borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",width:`${row.strength}%`,background:sColor(row.strength)}}/></div><span style={{fontSize:9,color:sColor(row.strength),fontFamily:"var(--mono)"}}>{row.strength}%</span></div>}</td>
                    <td><div style={{display:"flex",gap:3,flexWrap:"wrap"}}>{(row.tags||[]).map(t=><span key={t} className="tag">{t}</span>)}</div></td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
            <div style={{display:"flex",justifyContent:"flex-end",gap:7,marginTop:12}}>
              <button className="btn btn-ghost" onClick={reset}>← Chọn file khác</button>
              <button className="btn btn-success" disabled={validSel===0} onClick={doImport}>✅ Import {validSel} credentials</button>
            </div>
          </div>
        )}

        {step===3&&result&&(
          <div style={{textAlign:"center",padding:"28px 0"}}>
            <div style={{fontSize:48,marginBottom:12}}>🎉</div>
            <div style={{fontFamily:"var(--display)",fontSize:18,fontWeight:800,marginBottom:6}}>Import thành công!</div>
            <div style={{fontSize:12,color:"var(--text2)",marginBottom:16}}>Đã thêm <strong>{result.count}</strong> credentials vào Vault</div>
            <div style={{display:"flex",justifyContent:"center",gap:7,flexWrap:"wrap",marginBottom:20}}>
              {Object.entries(result.byCat).map(([cat,cnt])=>{const c=getCat(cat);return <span key={cat} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"5px 12px",borderRadius:7,background:`${c.color}18`,color:c.color,fontWeight:700,fontSize:11}}>{c.icon} {c.label} ×{cnt}</span>;})}
            </div>
            <div style={{display:"flex",justifyContent:"center",gap:9}}>
              <button className="btn btn-secondary" onClick={reset}>📥 Import tiếp</button>
              <button className="btn btn-primary">🔐 Xem Vault</button>
            </div>
          </div>
        )}
      </div>
      {toast&&<Toast msg={toast} onDone={()=>setToast(null)}/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ROOT APP
// ═══════════════════════════════════════════════════════════════════════════
export default function App(){
  const [page,setPage]=useState("dashboard");
  const [employees]=useState(INIT_EMPLOYEES);
  const [assets,setAssets]=useState(INIT_ASSETS);
  const [purchase,setPurchase]=useState(INIT_PURCHASE);
  const [creds,setCreds]=useState(INIT_CREDS);
  const [showAssign,setShowAssign]=useState(false);

  const PAGES={
    dashboard:{label:"Dashboard",    icon:"⬛",title:"Dashboard",          sub:"Tổng quan hệ thống quản lý IT"},
    assets:   {label:"Tài sản",      icon:"💻",title:"Quản lý Tài sản",    sub:"Danh sách thiết bị CNTT"},
    purchase: {label:"Mua sắm",      icon:"🛒",title:"Yêu cầu Mua sắm",   sub:"Tạo và quản lý yêu cầu mua thiết bị"},
    assign:   {label:"Cấp phát",     icon:"📋",title:"Cấp phát Tài sản",  sub:"Bàn giao thiết bị cho nhân sự"},
    vault:    {label:"Credential Vault",icon:"🔐",title:"Credential Vault",  sub:"Kho mật khẩu & thông tin đăng nhập"},
    import:   {label:"Import",        icon:"📥",title:"Import Credentials", sub:"Nhập dữ liệu từ Excel · CSV · JSON"},
  };
  const SECS=[
    {label:"Tổng quan",items:["dashboard"]},
    {label:"Tài sản IT",items:["assets","purchase","assign"]},
    {label:"Bảo mật",items:["vault","import"]},
  ];
  const BADGES={purchase:purchase.filter(p=>p.status==="pending").length,vault:creds.filter(c=>c.strength<65||isSoon(c.expiry)||isExp(c.expiry)).length};

  return(
    <>
      <style>{CSS}</style>
      <div className="app">
        <div className="sb">
          <div className="sb-logo">
            <div className="sb-logo-ic">⚙️</div>
            <div><div className="sb-logo-name">IT Asset Hub</div><div className="sb-logo-sub">Enterprise · v3</div></div>
          </div>
          <nav className="sb-nav">
            {SECS.map(sec=>(
              <div key={sec.label}>
                <div className="sb-sec">{sec.label}</div>
                {sec.items.map(k=>(
                  <button key={k} className={`sb-item ${page===k?"active":""}`} onClick={()=>setPage(k)}>
                    <span className="ic">{PAGES[k].icon}</span>{PAGES[k].label}
                    {BADGES[k]>0&&<span className="sb-badge">{BADGES[k]}</span>}
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="sb-foot">
            <div className="sb-user">
              <div className="sb-av">IT</div>
              <div><div style={{fontSize:11,fontWeight:600}}>IT Administrator</div><div style={{fontSize:9,color:"var(--text3)"}}>Full Access</div></div>
            </div>
          </div>
        </div>

        <div className="main">
          <div className="topbar">
            <div><div className="tb-title">{PAGES[page].title}</div><div className="tb-sub">{PAGES[page].sub}</div></div>
            <div className="tb-right">
              <button className="btn btn-primary btn-sm" onClick={()=>setShowAssign(true)}>+ Cấp phát</button>
            </div>
          </div>
          <div className="content">
            {page==="dashboard"&&<Dashboard employees={employees} assets={assets} purchase={purchase} creds={creds} onNav={setPage}/>}
            {page==="assets"   &&<AssetsPage employees={employees} assets={assets} setAssets={setAssets}/>}
            {page==="purchase" &&<PurchasePage purchase={purchase} setPurchase={setPurchase}/>}
            {page==="assign"   &&<AssignPage employees={employees} assets={assets} setAssets={setAssets} showAssignModal={showAssign} setShowAssignModal={setShowAssign}/>}
            {page==="vault"    &&<VaultPage creds={creds} setCreds={setCreds} employees={employees} assets={assets}/>}
            {page==="import"   &&<ImportPage setCreds={setCreds}/>}
          </div>
        </div>
      </div>
      {showAssign&&page!=="assign"&&(
        <AssignModal employees={employees} assets={assets} onClose={()=>setShowAssign(false)} onDone={(empId,ids)=>setAssets(p=>p.map(a=>ids.includes(a.id)?{...a,status:"assigned",emp:empId}:a))}/>
      )}
    </>
  );
}
