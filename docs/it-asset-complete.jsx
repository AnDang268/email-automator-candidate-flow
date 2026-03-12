import { useState, useRef, useEffect, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// MOCK DATA
// ═══════════════════════════════════════════════════════════════════════════
const INIT_EMPLOYEES = [
  { id:"EMP001", name:"Nguyễn Văn An",   department:"Engineering", position:"Senior Dev",      email:"an.nv@company.com",     avatar:"NV" },
  { id:"EMP002", name:"Trần Thị Bình",   department:"Marketing",   position:"Marketing Lead",  email:"binh.tt@company.com",   avatar:"TB" },
  { id:"EMP003", name:"Lê Minh Cường",   department:"Sales",       position:"Sales Manager",   email:"cuong.lm@company.com",  avatar:"LC" },
  { id:"EMP004", name:"Phạm Thu Dung",   department:"HR",          position:"HR Specialist",   email:"dung.pt@company.com",   avatar:"PD" },
  { id:"EMP005", name:"Hoàng Văn Em",    department:"Finance",     position:"Accountant",      email:"em.hv@company.com",     avatar:"HE" },
];
const INIT_ASSETS = [
  { id:"A001", name:'MacBook Pro 14"', category:"Laptop",     brand:"Apple",  model:"MBP14-M3",  serial:"C02ZK1ABMD6T", purchase_date:"2024-03-15", purchase_price:52000000, status:"assigned",    assigned_to:"EMP001", condition:"good", warranty_expiry:"2027-03-15" },
  { id:"A002", name:'Dell Monitor 27"',category:"Monitor",    brand:"Dell",   model:"U2722D",    serial:"CN-0XY123",    purchase_date:"2024-03-15", purchase_price:12500000, status:"assigned",    assigned_to:"EMP001", condition:"good", warranty_expiry:"2027-03-15" },
  { id:"A003", name:"iPhone 15 Pro",   category:"Mobile",     brand:"Apple",  model:"A2848",     serial:"F4GT8NXXX123", purchase_date:"2024-01-10", purchase_price:29000000, status:"assigned",    assigned_to:"EMP002", condition:"good", warranty_expiry:"2026-01-10" },
  { id:"A004", name:"ThinkPad X1 C11", category:"Laptop",     brand:"Lenovo", model:"X1C-Gen11", serial:"PF3A1234X",    purchase_date:"2023-11-20", purchase_price:38000000, status:"available",   assigned_to:null,     condition:"good", warranty_expiry:"2026-11-20" },
  { id:"A005", name:"Magic Keyboard",  category:"Peripheral", brand:"Apple",  model:"MK2C3LL/A", serial:"C3FG9ABCDEF",  purchase_date:"2024-03-15", purchase_price:3200000,  status:"assigned",    assigned_to:"EMP003", condition:"good", warranty_expiry:"2025-03-15" },
  { id:"A006", name:"Cisco IP Phone",  category:"Phone",      brand:"Cisco",  model:"CP-8861",   serial:"FCH2241G0BT",  purchase_date:"2023-05-10", purchase_price:6500000,  status:"maintenance", assigned_to:null,     condition:"fair", warranty_expiry:"2026-05-10" },
  { id:"A007", name:"HP LaserJet Pro", category:"Printer",    brand:"HP",     model:"M404dn",    serial:"PHBR123456",   purchase_date:"2022-08-01", purchase_price:8900000,  status:"available",   assigned_to:null,     condition:"good", warranty_expiry:"2025-08-01" },
];
const INIT_PURCHASE = [
  { id:"PR001", title:"Mua laptop cho team dev Q2/2025", items:[{ name:'MacBook Pro 16"', qty:3, est_price:65000000 }], status:"approved", created_at:"2025-02-10", total:195000000, note:"Cần gấp cho 3 dev mới" },
  { id:"PR002", title:"Monitor ergonomic cho văn phòng",  items:[{ name:"LG 32UN880",      qty:5, est_price:18000000 }], status:"pending",  created_at:"2025-03-01", total:90000000,  note:"Nâng cấp màn hình cũ" },
  { id:"PR003", title:"Headset cho team CS",              items:[{ name:"Jabra Evolve2 65", qty:10,est_price:5500000  }], status:"draft",    created_at:"2025-03-08", total:55000000,  note:"" },
];
const INIT_CREDS = [
  { id:"CR001", category:"server",   name:"Production Server #1",  description:"Ubuntu 22.04 - App Server",        tags:["production","ubuntu","critical"], fields:[{id:"f1",type:"text",    label:"IP / Host",    value:"103.82.xx.xx",         secret:false},{id:"f2",type:"text",    label:"Port SSH",     value:"22",                   secret:false},{id:"f3",type:"text",    label:"Username",     value:"ubuntu",               secret:false},{id:"f4",type:"password",label:"Password",     value:"Sup3rS3cur3!@#",       secret:true },{id:"f5",type:"textarea",label:"SSH Key",      value:"-----BEGIN RSA KEY-----",secret:true }], linked_asset:"A004", linked_employee:null, created_at:"2024-01-10", updated_at:"2025-02-20", created_by:"IT Admin", strength:92, expiry:"2026-01-10" },
  { id:"CR002", category:"cloud",    name:"AWS Production Account", description:"Amazon Web Services - Main org",   tags:["aws","cloud","production"],        fields:[{id:"f1",type:"text",    label:"Account ID",   value:"123456789012",         secret:false},{id:"f2",type:"text",    label:"Root Email",   value:"aws-root@company.com", secret:false},{id:"f3",type:"password",label:"Root Password", value:"AwsR00t!2024#Secure",   secret:true },{id:"f4",type:"text",    label:"Access Key ID",value:"AKIAIOSFODNN7EXAMPLE",  secret:false},{id:"f5",type:"password",label:"Secret Key",   value:"wJalrXUtnFEMI/example", secret:true }], linked_asset:null, linked_employee:null, created_at:"2023-05-15", updated_at:"2025-01-05", created_by:"IT Admin", strength:88, expiry:null },
  { id:"CR003", category:"device",   name:'MacBook Pro - Nguyễn An',description:"MBP 14 M3 của EMP001",             tags:["macbook","personal"],              fields:[{id:"f1",type:"text",    label:"Serial",       value:"C02ZK1ABMD6T",         secret:false},{id:"f2",type:"text",    label:"macOS User",   value:"anvn",                 secret:false},{id:"f3",type:"password",label:"Login Pass",   value:"An@2024!mbp",          secret:true },{id:"f4",type:"password",label:"FileVault Key",value:"AAAA-BBBB-CCCC-DD",    secret:true }], linked_asset:"A001", linked_employee:"EMP001", created_at:"2024-03-20", updated_at:"2024-03-20", created_by:"IT Admin", strength:75, expiry:null },
  { id:"CR004", category:"software", name:"Adobe Creative Cloud",  description:"License team design - 5 seats",    tags:["adobe","design","license"],        fields:[{id:"f1",type:"text",    label:"Admin Email",  value:"adobe-admin@company.com",secret:false},{id:"f2",type:"password",label:"Password",     value:"AdobeCC!2024Ent",      secret:true },{id:"f3",type:"text",    label:"License Key",  value:"ADBE-XXXX-YYYY-ZZZZ",  secret:false},{id:"f4",type:"text",    label:"Plan",         value:"CC for Teams",         secret:false}], linked_asset:null, linked_employee:null, created_at:"2023-03-01", updated_at:"2025-03-01", created_by:"IT Admin", strength:82, expiry:"2026-03-01" },
  { id:"CR005", category:"network",  name:"Cisco Router - HQ",     description:"Core router văn phòng chính",      tags:["cisco","network","critical"],      fields:[{id:"f1",type:"text",    label:"IP Mgmt",      value:"192.168.1.1",          secret:false},{id:"f2",type:"text",    label:"Username",     value:"admin",                secret:false},{id:"f3",type:"password",label:"Password",     value:"C1sc0!Network2024",    secret:true },{id:"f4",type:"password",label:"Enable Pass",  value:"Enabl3!Secret",        secret:true }], linked_asset:null, linked_employee:null, created_at:"2023-08-10", updated_at:"2024-11-15", created_by:"IT Admin", strength:90, expiry:null },
  { id:"CR006", category:"social",   name:"Facebook Fanpage",      description:"Trang fanpage chính thức công ty", tags:["facebook","social","marketing"],   fields:[{id:"f1",type:"text",    label:"Page URL",     value:"fb.com/companypage",   secret:false},{id:"f2",type:"text",    label:"Admin Email",  value:"fb@company.com",       secret:false},{id:"f3",type:"password",label:"Password",     value:"Fb@Company2024!",      secret:true },{id:"f4",type:"password",label:"2FA Backup",   value:"JBSWY3DPEHPK3PXP",     secret:true }], linked_asset:null, linked_employee:"EMP002", created_at:"2022-06-15", updated_at:"2024-12-01", created_by:"IT Admin", strength:78, expiry:null },
  { id:"CR007", category:"domain",   name:"company.com - GoDaddy", description:"Domain chính + hosting WordPress", tags:["domain","godaddy","hosting"],      fields:[{id:"f1",type:"text",    label:"Registrar",    value:"GoDaddy",              secret:false},{id:"f2",type:"text",    label:"Account",      value:"domain@company.com",   secret:false},{id:"f3",type:"password",label:"Password",     value:"GoDaddy!Domain2025",   secret:true },{id:"f4",type:"password",label:"cPanel Pass",  value:"cPan3l!Hosting#",      secret:true },{id:"f5",type:"password",label:"WP Admin Pass",value:"Wordpress!Admin2024",  secret:true }], linked_asset:null, linked_employee:null, created_at:"2022-08-15", updated_at:"2025-01-20", created_by:"IT Admin", strength:65, expiry:"2026-08-15" },
];
const AUDIT_LOG = [
  { id:1, user:"IT Admin", action:"viewed",          target:"AWS Production Account",  time:"2025-03-12 14:32", ip:"192.168.1.50" },
  { id:2, user:"IT Admin", action:"copied_password", target:"Production Server #1",    time:"2025-03-12 11:15", ip:"192.168.1.50" },
  { id:3, user:"IT Admin", action:"updated",         target:"Facebook Fanpage",        time:"2025-03-11 16:40", ip:"192.168.1.50" },
  { id:4, user:"IT Admin", action:"created",         target:"company.com - GoDaddy",   time:"2025-03-10 09:20", ip:"192.168.1.50" },
];

// ═══════════════════════════════════════════════════════════════════════════
// CONSTANTS & HELPERS
// ═══════════════════════════════════════════════════════════════════════════
const CRED_CATS = [
  { id:"device",   label:"Thiết bị",        icon:"💻", color:"#4F8EF7" },
  { id:"server",   label:"Server / VPS",     icon:"🖥️", color:"#10B981" },
  { id:"software", label:"Phần mềm",         icon:"📦", color:"#F59E0B" },
  { id:"cloud",    label:"Cloud / SaaS",     icon:"☁️", color:"#6C63FF" },
  { id:"domain",   label:"Domain / Hosting", icon:"🌐", color:"#EF4444" },
  { id:"social",   label:"Tài sản số",       icon:"📱", color:"#EC4899" },
  { id:"network",  label:"Hạ tầng mạng",     icon:"🔌", color:"#14B8A6" },
  { id:"other",    label:"Khác",             icon:"🗂️", color:"#8B5CF6" },
];
const CRED_TEMPLATES = {
  server:   [{type:"text",label:"IP / Host",secret:false,value:""},{type:"text",label:"Port",secret:false,value:"22"},{type:"text",label:"Username",secret:false,value:"root"},{type:"password",label:"Password",secret:true,value:""},{type:"textarea",label:"SSH Private Key",secret:true,value:""}],
  device:   [{type:"text",label:"Serial Number",secret:false,value:""},{type:"text",label:"Login User",secret:false,value:""},{type:"password",label:"Login Password",secret:true,value:""},{type:"password",label:"BIOS Password",secret:true,value:""}],
  cloud:    [{type:"text",label:"Account Email",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""},{type:"text",label:"Account ID",secret:false,value:""},{type:"text",label:"Access Key",secret:false,value:""},{type:"password",label:"Secret Key",secret:true,value:""}],
  software: [{type:"text",label:"Email / Username",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""},{type:"text",label:"License Key",secret:false,value:""},{type:"text",label:"Số seats",secret:false,value:""}],
  domain:   [{type:"text",label:"Registrar",secret:false,value:""},{type:"text",label:"Account Email",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""},{type:"text",label:"Ngày hết hạn",secret:false,value:""},{type:"password",label:"cPanel Password",secret:true,value:""}],
  social:   [{type:"url",label:"URL",secret:false,value:""},{type:"text",label:"Email / User",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""},{type:"password",label:"2FA / Backup Code",secret:true,value:""}],
  network:  [{type:"text",label:"IP Management",secret:false,value:"192.168.1.1"},{type:"text",label:"Username",secret:false,value:"admin"},{type:"password",label:"Password",secret:true,value:""},{type:"password",label:"Enable Secret",secret:true,value:""}],
  other:    [{type:"text",label:"Username",secret:false,value:""},{type:"password",label:"Password",secret:true,value:""}],
};

const fmtPrice = n => n ? new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND"}).format(n) : "—";
const fmtDate  = d => d ? new Date(d).toLocaleDateString("vi-VN") : "—";
const getCat   = id => CRED_CATS.find(c=>c.id===id)||CRED_CATS[7];
const getEmp   = (list,id) => list.find(e=>e.id===id);
const getAst   = (list,id) => list.find(a=>a.id===id);
const catIcon  = cat => ({Laptop:"💻",Monitor:"🖥️",Mobile:"📱",Peripheral:"⌨️",Phone:"☎️",Printer:"🖨️"}[cat]||"📦");
const isExpiringSoon = d => { if(!d) return false; const diff=(new Date(d)-new Date())/86400000; return diff>0&&diff<60; };
const isExpired      = d => d && new Date(d)<new Date();
const sColor = s => s>=85?"#10B981":s>=65?"#F59E0B":"#EF4444";
const sLabel = s => s>=85?"Mạnh":s>=65?"Trung bình":"Yếu";
const calcStr = p => { if(!p) return 0; let s=0; if(p.length>=8)s+=20; if(p.length>=12)s+=15; if(p.length>=16)s+=10; if(/[a-z]/.test(p))s+=10; if(/[A-Z]/.test(p))s+=15; if(/[0-9]/.test(p))s+=15; if(/[^a-zA-Z0-9]/.test(p))s+=15; return Math.min(s,100); };
const genPass = (len=16) => { const c="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-="; return Array.from({length:len},()=>c[Math.floor(Math.random()*c.length)]).join(""); };

// ═══════════════════════════════════════════════════════════════════════════
// GLOBAL CSS
// ═══════════════════════════════════════════════════════════════════════════
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Syne:wght@700;800&family=JetBrains+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
:root{
  --bg:#080B12; --s1:#0D1119; --s2:#111622; --s3:#17202E; --s4:#1D2639;
  --b1:#1D2639; --b2:#273047; --b3:#34405A;
  --accent:#4F8EF7; --accent2:#6C63FF;
  --green:#10B981; --yellow:#F59E0B; --red:#EF4444; --pink:#EC4899; --teal:#14B8A6;
  --text:#E2E8F6; --text2:#8B97B5; --text3:#424E6A;
  --font:'Plus Jakarta Sans',sans-serif; --display:'Syne',sans-serif; --mono:'JetBrains Mono',monospace;
  --r:8px; --r2:14px; --shadow:0 8px 32px rgba(0,0,0,.5);
}
body{font-family:var(--font);background:var(--bg);color:var(--text);min-height:100vh;}
/* Layout */
.app{display:flex;height:100vh;overflow:hidden;}
/* Sidebar */
.sidebar{width:220px;min-width:220px;background:var(--s1);border-right:1px solid var(--b1);display:flex;flex-direction:column;}
.sb-logo{padding:16px 14px 14px;border-bottom:1px solid var(--b1);display:flex;align-items:center;gap:10px;}
.sb-logo-icon{width:32px;height:32px;border-radius:8px;background:linear-gradient(135deg,var(--accent),var(--accent2));display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;}
.sb-logo-name{font-family:var(--display);font-size:13px;font-weight:800;letter-spacing:-.2px;}
.sb-logo-sub{font-size:9px;color:var(--text3);font-family:var(--mono);letter-spacing:.8px;text-transform:uppercase;}
.sb-nav{flex:1;padding:10px 8px;overflow-y:auto;}
.sb-sec{font-size:9px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:1.2px;padding:10px 8px 4px;}
.sb-item{width:100%;display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:6px;cursor:pointer;border:none;background:none;color:var(--text2);font-size:12px;font-weight:500;font-family:var(--font);transition:all .12s;margin-bottom:1px;text-align:left;}
.sb-item:hover{background:var(--s3);color:var(--text);}
.sb-item.active{background:rgba(79,142,247,.12);color:var(--accent);}
.sb-item .ic{font-size:14px;width:16px;text-align:center;flex-shrink:0;}
.sb-badge{margin-left:auto;background:var(--red);color:#fff;border-radius:10px;padding:1px 5px;font-size:9px;font-weight:700;}
.sb-count{margin-left:auto;color:var(--text3);font-size:10px;font-family:var(--mono);}
.sb-foot{padding:10px 8px;border-top:1px solid var(--b1);}
.sb-user{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:6px;}
.sb-av{width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--accent2));display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;flex-shrink:0;}
/* Main */
.main{flex:1;display:flex;flex-direction:column;overflow:hidden;}
.topbar{height:50px;background:var(--s1);border-bottom:1px solid var(--b1);display:flex;align-items:center;padding:0 20px;gap:12px;flex-shrink:0;}
.tb-title{font-family:var(--display);font-size:14px;font-weight:800;}
.tb-sub{font-size:10px;color:var(--text3);margin-top:1px;}
.tb-right{margin-left:auto;display:flex;align-items:center;gap:6px;}
.content{flex:1;overflow-y:auto;padding:20px;}
/* Buttons */
.btn{display:inline-flex;align-items:center;gap:5px;padding:7px 13px;border-radius:var(--r);font-size:12px;font-weight:600;cursor:pointer;border:none;font-family:var(--font);transition:all .12s;white-space:nowrap;}
.btn-primary{background:var(--accent);color:#fff;} .btn-primary:hover{background:#3a7ce8;}
.btn-primary:disabled{background:var(--b2);color:var(--text3);cursor:not-allowed;}
.btn-secondary{background:var(--s3);color:var(--text);border:1px solid var(--b2);} .btn-secondary:hover{background:var(--s4);}
.btn-success{background:var(--green);color:#fff;} .btn-success:hover{background:#0da870;}
.btn-danger{background:rgba(239,68,68,.12);color:var(--red);border:1px solid rgba(239,68,68,.2);} .btn-danger:hover{background:rgba(239,68,68,.2);}
.btn-ghost{background:transparent;color:var(--text2);} .btn-ghost:hover{background:var(--s3);color:var(--text);}
.btn-sm{padding:5px 10px;font-size:11px;border-radius:6px;}
.btn-xs{padding:3px 7px;font-size:10px;border-radius:5px;}
/* Cards */
.card{background:var(--s1);border:1px solid var(--b1);border-radius:var(--r2);padding:18px 20px;}
.card-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;}
.card-title{font-size:13px;font-weight:700;}
.card-sub{font-size:10px;color:var(--text3);margin-top:2px;}
/* Stats grid */
.stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px;}
.stat-card{background:var(--s1);border:1px solid var(--b1);border-radius:var(--r2);padding:14px 16px;position:relative;overflow:hidden;}
.stat-card::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;}
.stat-card.blue::before{background:linear-gradient(90deg,var(--accent),var(--accent2));}
.stat-card.green::before{background:var(--green);}
.stat-card.yellow::before{background:var(--yellow);}
.stat-card.red::before{background:var(--red);}
.stat-num{font-family:var(--display);font-size:26px;font-weight:800;letter-spacing:-1px;margin:4px 0;}
.stat-label{font-size:10px;color:var(--text3);font-weight:500;}
.stat-icon{position:absolute;right:14px;top:14px;font-size:20px;opacity:.15;}
/* Table */
.tbl-wrap{overflow-x:auto;}
table{width:100%;border-collapse:collapse;font-size:11.5px;}
th{text-align:left;padding:9px 12px;font-size:9.5px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.8px;border-bottom:1px solid var(--b1);white-space:nowrap;}
td{padding:11px 12px;border-bottom:1px solid var(--b1);vertical-align:middle;}
tr:last-child td{border-bottom:none;}
tr:hover td{background:var(--s2);}
/* Badge */
.badge{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:20px;font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;}
.badge .dot{width:4px;height:4px;border-radius:50%;background:currentColor;}
.badge-available{background:rgba(16,185,129,.12);color:var(--green);}
.badge-assigned{background:rgba(79,142,247,.12);color:var(--accent);}
.badge-maintenance{background:rgba(245,158,11,.12);color:var(--yellow);}
.badge-retired{background:rgba(239,68,68,.12);color:var(--red);}
.badge-pending{background:rgba(245,158,11,.12);color:var(--yellow);}
.badge-approved{background:rgba(16,185,129,.12);color:var(--green);}
.badge-draft{background:rgba(92,99,120,.2);color:var(--text3);}
/* Emp chip */
.emp-chip{display:inline-flex;align-items:center;gap:5px;background:var(--s3);border-radius:20px;padding:2px 9px 2px 3px;}
.emp-av{width:18px;height:18px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--accent2));display:flex;align-items:center;justify-content:center;font-size:7px;font-weight:700;color:#fff;flex-shrink:0;}
/* Asset mini */
.asset-mini{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--s2);border-radius:10px;border:1px solid var(--b1);margin-bottom:6px;}
.asset-mini-icon{width:32px;height:32px;border-radius:7px;background:linear-gradient(135deg,rgba(79,142,247,.15),rgba(108,99,255,.15));display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;}
/* Asset tag */
.atag{display:inline-flex;align-items:center;gap:4px;background:var(--s3);border:1px solid var(--b2);border-radius:5px;padding:3px 7px;font-size:10px;font-weight:500;margin:2px;}
/* Form */
.fg{margin-bottom:13px;}
.flbl{font-size:10.5px;font-weight:600;color:var(--text2);margin-bottom:5px;display:block;}
.flbl span{color:var(--red);margin-left:2px;}
.fi,.fsl,.fta{width:100%;padding:8px 11px;background:var(--s2);border:1px solid var(--b2);border-radius:var(--r);color:var(--text);font-size:12px;font-family:var(--font);outline:none;transition:border .12s;}
.fi:focus,.fsl:focus,.fta:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(79,142,247,.1);}
.fta{resize:vertical;min-height:72px;font-family:var(--mono);font-size:11px;}
.fsl option{background:var(--s2);}
/* Modal */
.modal-ov{position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px);animation:fadeIn .15s;}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
.modal{background:var(--s1);border:1px solid var(--b2);border-radius:var(--r2);width:100%;max-height:92vh;overflow-y:auto;box-shadow:var(--shadow);animation:slideUp .2s ease;}
@keyframes slideUp{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
.modal-sm{max-width:460px;} .modal-md{max-width:620px;} .modal-lg{max-width:800px;} .modal-xl{max-width:960px;}
.modal-hd{display:flex;align-items:center;justify-content:space-between;padding:18px 22px 0;margin-bottom:16px;}
.modal-title{font-family:var(--display);font-size:15px;font-weight:800;}
.modal-bd{padding:0 22px 18px;}
.modal-ft{padding:13px 22px;border-top:1px solid var(--b1);display:flex;align-items:center;justify-content:flex-end;gap:8px;}
.btn-close{width:26px;height:26px;border-radius:6px;background:var(--s3);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--text2);font-size:14px;}
/* Filters */
.filter-bar{display:flex;align-items:center;gap:6px;margin-bottom:14px;flex-wrap:wrap;}
.fchip{padding:4px 11px;border-radius:20px;font-size:10.5px;font-weight:600;cursor:pointer;border:1px solid var(--b1);background:none;color:var(--text3);transition:all .12s;font-family:var(--font);}
.fchip.active{background:var(--accent);border-color:var(--accent);color:#fff;}
.fchip-outline{border:1px solid var(--b2);color:var(--text3);}
.fchip-outline.active{border-color:var(--accent);color:var(--accent);background:rgba(79,142,247,.08);}
/* Search */
.search-box{display:flex;align-items:center;gap:7px;background:var(--s2);border:1px solid var(--b1);border-radius:var(--r);padding:6px 10px;}
.search-box input{background:none;border:none;outline:none;color:var(--text);font-size:12px;font-family:var(--font);width:100%;}
/* Tabs */
.tabs{display:flex;gap:2px;background:var(--s2);border-radius:10px;padding:3px;margin-bottom:16px;}
.tab{padding:6px 14px;border-radius:7px;font-size:11.5px;font-weight:600;cursor:pointer;border:none;background:none;color:var(--text2);transition:all .12s;font-family:var(--font);}
.tab.active{background:var(--s1);color:var(--text);box-shadow:0 1px 4px rgba(0,0,0,.3);}
/* Steps */
.steps{display:flex;align-items:center;margin-bottom:22px;}
.step-item{display:flex;align-items:center;gap:8px;flex:1;}
.step-dot{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;flex-shrink:0;border:2px solid var(--b2);color:var(--text3);}
.step-dot.done{background:var(--green);border-color:var(--green);color:#fff;}
.step-dot.active{background:var(--accent);border-color:var(--accent);color:#fff;}
.step-line{flex:1;height:1px;background:var(--b1);}
.step-line.done{background:var(--green);}
.step-lbl{font-size:10px;color:var(--text3);margin-top:3px;}
/* Grid */
.g2{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}
.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;}
/* Divider */
.divider{border:none;border-top:1px solid var(--b1);margin:14px 0;}
/* Info rows */
.info-row{display:flex;gap:8px;align-items:baseline;margin-bottom:9px;}
.info-lbl{font-size:10.5px;color:var(--text3);min-width:130px;}
.info-val{font-size:12px;font-weight:500;}
/* Vault: credential list */
.vault-wrap{display:flex;overflow:hidden;flex:1;}
.cred-list-panel{width:300px;min-width:300px;background:var(--s1);border-right:1px solid var(--b1);display:flex;flex-direction:column;}
.clp-top{padding:10px 12px;border-bottom:1px solid var(--b1);}
.cred-list{flex:1;overflow-y:auto;}
.cred-item{padding:11px 13px;border-bottom:1px solid var(--b1);cursor:pointer;transition:background .1s;border-left:2px solid transparent;}
.cred-item:hover{background:var(--s2);}
.cred-item.sel{background:var(--s3);border-left-color:var(--accent);}
.ci-hd{display:flex;align-items:center;gap:7px;margin-bottom:5px;}
.ci-icon{width:28px;height:28px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;}
.ci-name{font-size:12px;font-weight:600;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ci-meta{display:flex;align-items:center;gap:6px;margin-top:5px;}
.ci-sbar{width:34px;height:3px;border-radius:2px;background:var(--b2);overflow:hidden;}
.ci-sfill{height:100%;border-radius:2px;}
.ci-tag{padding:1px 5px;border-radius:4px;font-size:9px;font-weight:600;background:var(--s4);color:var(--text3);}
/* Vault detail */
.cred-detail{flex:1;display:flex;flex-direction:column;overflow:hidden;background:var(--bg);}
.detail-hd{padding:18px 22px 14px;border-bottom:1px solid var(--b1);display:flex;align-items:flex-start;gap:12px;flex-shrink:0;background:var(--s1);}
.dh-icon{width:42px;height:42px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:21px;flex-shrink:0;}
.dh-name{font-family:var(--display);font-size:16px;font-weight:800;}
.dh-tags{display:flex;gap:4px;margin-top:7px;flex-wrap:wrap;}
.tag-chip{padding:2px 7px;border-radius:5px;font-size:9.5px;font-weight:600;background:var(--s3);color:var(--text2);border:1px solid var(--b2);}
.detail-body{flex:1;overflow-y:auto;padding:18px 22px;}
.sec-title{font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:var(--text3);margin-bottom:10px;}
/* Field rows */
.field-row{display:grid;grid-template-columns:130px 1fr auto;border:1px solid var(--b1);border-radius:var(--r);margin-bottom:5px;overflow:hidden;transition:border-color .12s;}
.field-row:hover{border-color:var(--b2);}
.field-lbl-cell{padding:9px 11px;background:var(--s2);border-right:1px solid var(--b1);font-size:10px;font-weight:600;color:var(--text3);display:flex;align-items:center;}
.field-val-cell{padding:9px 13px;display:flex;align-items:center;flex:1;min-width:0;font-family:var(--mono);font-size:11.5px;color:var(--text);}
.field-act-cell{display:flex;align-items:center;gap:1px;padding:3px;background:var(--s2);border-left:1px solid var(--b1);}
.icon-btn{width:27px;height:27px;border-radius:6px;border:none;cursor:pointer;background:transparent;color:var(--text3);font-size:13px;display:flex;align-items:center;justify-content:center;transition:all .12s;}
.icon-btn:hover{background:var(--s4);color:var(--text);}
.icon-btn.ok{color:var(--green);}
/* Strength bar */
.str-section{display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--s2);border-radius:var(--r);border:1px solid var(--b1);margin-bottom:14px;}
.str-bar-full{flex:1;height:5px;background:var(--b2);border-radius:3px;overflow:hidden;}
.str-bar-fill{height:100%;border-radius:3px;transition:width .4s;}
/* Meta */
.meta-card{padding:9px 13px;background:var(--s2);border-radius:var(--r);border:1px solid var(--b1);}
.meta-lbl{font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:.8px;font-weight:600;margin-bottom:3px;}
.meta-val{font-size:11.5px;font-weight:500;}
/* Linked */
.linked-item{display:flex;align-items:center;gap:9px;padding:9px 11px;background:var(--s2);border-radius:var(--r);border:1px solid var(--b1);margin-bottom:5px;}
/* Cat cards */
.cat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;}
.cat-card{padding:9px 7px;border-radius:var(--r);border:1px solid var(--b1);cursor:pointer;transition:all .12s;text-align:center;background:var(--s2);}
.cat-card:hover{border-color:var(--b2);background:var(--s3);}
.cat-card.sel{border-color:var(--accent);background:rgba(79,142,247,.08);}
/* Dyn fields */
.dyn-row{display:grid;grid-template-columns:120px 1fr 90px 26px;gap:5px;margin-bottom:5px;align-items:flex-start;}
/* Pass gen */
.pass-preview{flex:1;padding:7px 10px;background:var(--s3);border-radius:var(--r);font-family:var(--mono);font-size:11px;color:var(--text);border:1px solid var(--b2);word-break:break-all;}
/* Import */
.drop-zone{border:2px dashed var(--b2);border-radius:var(--r2);padding:36px 20px;text-align:center;cursor:pointer;transition:all .2s;position:relative;background:var(--s2);}
.drop-zone:hover,.drop-zone.drag-over{border-color:var(--accent);background:rgba(79,142,247,.04);}
.drop-zone input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;}
.fmt-tag{padding:4px 11px;border-radius:20px;font-size:10px;font-weight:700;border:1px solid;}
.tpl-section{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px;}
.tpl-card{padding:13px 14px;background:var(--s2);border:1px solid var(--b2);border-radius:var(--r);display:flex;align-items:flex-start;gap:9px;cursor:pointer;transition:all .15s;}
.tpl-card:hover{border-color:var(--accent);background:rgba(79,142,247,.04);}
/* Preview table */
.prev-wrap{overflow-x:auto;max-height:380px;overflow-y:auto;}
.summary-bar{display:flex;align-items:center;gap:14px;padding:10px 14px;background:var(--s2);border-radius:var(--r);border:1px solid var(--b1);margin-bottom:12px;}
.sum-num{font-family:var(--display);font-size:20px;font-weight:800;}
.row-chk{width:15px;height:15px;border-radius:3px;border:2px solid var(--b2);cursor:pointer;background:var(--s3);display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.row-chk.chk{background:var(--accent);border-color:var(--accent);}
/* Toast */
.toast{position:fixed;bottom:22px;right:22px;z-index:9999;background:var(--s3);border:1px solid var(--b2);border-radius:10px;padding:9px 15px;font-size:12px;font-weight:500;display:flex;align-items:center;gap:7px;box-shadow:var(--shadow);animation:fadeIn .2s ease;}
/* Alerts */
.alert{padding:9px 13px;border-radius:var(--r);font-size:11.5px;display:flex;align-items:flex-start;gap:7px;margin-bottom:10px;}
.alert-error{background:rgba(239,68,68,.07);border:1px solid rgba(239,68,68,.2);color:var(--red);}
.alert-warn{background:rgba(245,158,11,.07);border:1px solid rgba(245,158,11,.2);color:var(--yellow);}
.alert-info{background:rgba(79,142,247,.07);border:1px solid rgba(79,142,247,.2);color:var(--accent);}
.alert-ok{background:rgba(16,185,129,.07);border:1px solid rgba(16,185,129,.2);color:var(--green);}
/* Empty */
.empty{text-align:center;padding:36px;color:var(--text3);}
.empty .ei{font-size:38px;margin-bottom:10px;}
/* Misc */
.mono{font-family:var(--mono);font-size:11px;}
.price{font-family:var(--mono);font-size:11px;}
::-webkit-scrollbar{width:4px;height:4px;}
::-webkit-scrollbar-thumb{background:var(--b2);border-radius:2px;}
`;

// ═══════════════════════════════════════════════════════════════════════════
// SHARED SMALL COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════
function Toast({ msg, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2200); return () => clearTimeout(t); }, []);
  return <div className="toast">✅ {msg}</div>;
}

function Badge({ status }) {
  const MAP = { available:["badge-available","Sẵn sàng"], assigned:["badge-assigned","Đã cấp phát"], maintenance:["badge-maintenance","Bảo trì"], retired:["badge-retired","Thanh lý"], pending:["badge-pending","Chờ duyệt"], approved:["badge-approved","Đã duyệt"], draft:["badge-draft","Nháp"], active:["badge-assigned","Đang dùng"] };
  const [cls, lbl] = MAP[status] || ["badge-draft", status];
  return <span className={`badge ${cls}`}><span className="dot" />{lbl}</span>;
}

function Modal({ title, size="md", onClose, children, footer }) {
  return (
    <div className="modal-ov" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className={`modal modal-${size}`}>
        <div className="modal-hd">
          <div className="modal-title">{title}</div>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-bd">{children}</div>
        {footer && <div className="modal-ft">{footer}</div>}
      </div>
    </div>
  );
}

function Steps({ current, labels }) {
  return (
    <div className="steps">
      {labels.map((lbl, i) => {
        const n = i+1; const done = current>n; const active = current===n;
        return (
          <div key={n} className="step-item">
            {i>0 && <div className={`step-line ${current>n?"done":""}`} />}
            <div style={{display:"flex",flexDirection:"column",alignItems:"center"}}>
              <div className={`step-dot ${done?"done":active?"active":""}`}>{done?"✓":n}</div>
              <div className="step-lbl">{lbl}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// PRINT RECEIPT
// ═══════════════════════════════════════════════════════════════════════════
function PrintReceiptModal({ employee, assets, onClose }) {
  const now = new Date().toLocaleDateString("vi-VN");
  const rid  = `BG-${Date.now().toString().slice(-6)}`;
  const total = assets.reduce((s,a) => s+(a.purchase_price||0), 0);

  const handlePrint = () => {
    const w = window.open("","_blank");
    w.document.write(`<!DOCTYPE html><html><head><title>Phiếu Bàn Giao ${rid}</title>
<style>body{font-family:'Segoe UI',sans-serif;color:#1a1a1a;padding:32px;max-width:720px;margin:0 auto;}
h1{font-size:20px;font-weight:800;text-align:center;margin-bottom:3px;}
.sub{text-align:center;font-size:11px;color:#666;margin-bottom:22px;}
.ig{display:grid;grid-template-columns:1fr 1fr;gap:14px;background:#f8f9fb;padding:14px;border-radius:8px;margin-bottom:18px;}
.ig label{font-size:9px;text-transform:uppercase;color:#888;font-weight:600;display:block;margin-bottom:2px;}
.ig span{font-size:12px;font-weight:600;}
table{width:100%;border-collapse:collapse;}
th{background:#f0f2f5;padding:8px 10px;text-align:left;font-size:9px;text-transform:uppercase;letter-spacing:.5px;color:#555;}
td{padding:10px;border-bottom:1px solid #eee;font-size:11px;}
.tot td{font-weight:700;background:#f8f9fb;}
.signs{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:36px;text-align:center;}
.sl{border-top:1px solid #333;padding-top:6px;font-size:10px;color:#888;margin-top:44px;}
.st{font-weight:700;font-size:12px;}</style></head>
<body><h1>PHIẾU BÀN GIAO TÀI SẢN CNTT</h1>
<p class="sub">Số: ${rid} | Ngày: ${now}</p>
<div class="ig">
  <div><label>Người nhận</label><span>${employee.name}</span></div>
  <div><label>Phòng ban</label><span>${employee.department}</span></div>
  <div><label>Chức vụ</label><span>${employee.position}</span></div>
  <div><label>Email</label><span>${employee.email}</span></div>
  <div><label>Ngày bàn giao</label><span>${now}</span></div>
  <div><label>Người giao</label><span>Phòng IT</span></div>
</div>
<table><thead><tr><th>#</th><th>Tên thiết bị</th><th>Loại</th><th>Serial</th><th>Tình trạng</th><th>Giá trị</th></tr></thead>
<tbody>${assets.map((a,i)=>`<tr><td>${i+1}</td><td><b>${a.name}</b></td><td>${a.category}</td><td style="font-family:monospace;font-size:10px">${a.serial}</td><td>Tốt</td><td>${fmtPrice(a.purchase_price)}</td></tr>`).join("")}
<tr class="tot"><td colspan="5" style="text-align:right">Tổng giá trị bàn giao:</td><td>${fmtPrice(total)}</td></tr></tbody></table>
<div class="signs"><div><p class="st">Người giao</p><div class="sl">Phòng IT</div></div><div><p class="st">Người nhận</p><div class="sl">${employee.name}</div></div></div>
</body></html>`);
    w.document.close(); w.print();
  };

  return (
    <Modal title="Xem trước Phiếu Bàn Giao" size="lg" onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Đóng</button><button className="btn btn-primary" onClick={handlePrint}>🖨️ In phiếu</button></>}>
      <div style={{background:"#fff",borderRadius:10,padding:26,color:"#1a1a1a"}}>
        <div style={{textAlign:"center",marginBottom:18}}>
          <div style={{fontSize:18,fontWeight:800}}>PHIẾU BÀN GIAO TÀI SẢN CNTT</div>
          <div style={{fontSize:11,color:"#888",marginTop:3}}>Số: {rid} | Ngày: {now}</div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,background:"#f8f9fb",padding:14,borderRadius:8,marginBottom:14}}>
          {[["Người nhận",employee.name],["Phòng ban",employee.department],["Chức vụ",employee.position],["Email",employee.email],["Ngày bàn giao",now],["Người giao","Phòng IT"]].map(([l,v])=>(
            <div key={l}><div style={{fontSize:9,textTransform:"uppercase",color:"#888",fontWeight:600,marginBottom:2}}>{l}</div><div style={{fontSize:12,fontWeight:600}}>{v}</div></div>
          ))}
        </div>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
          <thead><tr style={{background:"#f0f2f5"}}>{["#","Thiết bị","Loại","Serial","Giá trị"].map(h=><th key={h} style={{padding:"7px 9px",textAlign:"left",fontSize:9,textTransform:"uppercase",color:"#555"}}>{h}</th>)}</tr></thead>
          <tbody>
            {assets.map((a,i)=>(
              <tr key={a.id}><td style={{padding:"9px",borderBottom:"1px solid #eee"}}>{i+1}</td><td style={{padding:"9px",borderBottom:"1px solid #eee",fontWeight:600}}>{a.name}</td><td style={{padding:"9px",borderBottom:"1px solid #eee"}}>{a.category}</td><td style={{padding:"9px",borderBottom:"1px solid #eee",fontFamily:"monospace",fontSize:10}}>{a.serial}</td><td style={{padding:"9px",borderBottom:"1px solid #eee",fontWeight:600}}>{fmtPrice(a.purchase_price)}</td></tr>
            ))}
            <tr><td colSpan={4} style={{padding:"9px",textAlign:"right",fontWeight:700,background:"#f8f9fb"}}>Tổng:</td><td style={{padding:"9px",fontWeight:800,background:"#f8f9fb",color:"#1a56db"}}>{fmtPrice(total)}</td></tr>
          </tbody>
        </table>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:40,marginTop:30,textAlign:"center"}}>
          {[["Người giao","Phòng IT"],["Người nhận",employee.name]].map(([t,n])=>(
            <div key={t}><div style={{fontWeight:700,fontSize:12}}>{t}</div><div style={{fontSize:10,color:"#888",marginBottom:38}}>(Ký, ghi rõ họ tên)</div><div style={{borderTop:"1px solid #333",paddingTop:5,fontSize:10,color:"#888"}}>{n}</div></div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ASSET MANAGEMENT PAGES
// ═══════════════════════════════════════════════════════════════════════════
function AssignModal({ employees, assets, onClose, onSuccess }) {
  const [step, setStep] = useState(1);
  const [empId, setEmpId] = useState("");
  const [selAssets, setSelAssets] = useState([]);
  const [note, setNote] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);

  const emp = getEmp(employees, empId);
  const available = assets.filter(a => a.status==="available");
  const toggle = id => setSelAssets(prev => prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  const chosen = selAssets.map(id => getAst(assets,id)).filter(Boolean);

  if (showReceipt && emp) {
    return <PrintReceiptModal employee={emp} assets={chosen} onClose={() => { onSuccess && onSuccess(empId, selAssets, note); onClose(); }} />;
  }

  return (
    <Modal title="Cấp phát tài sản cho nhân sự" size="lg" onClose={onClose}
      footer={<>
        {step>1 && <button className="btn btn-ghost" onClick={()=>setStep(s=>s-1)}>← Quay lại</button>}
        <button className="btn btn-ghost" onClick={onClose}>Hủy</button>
        {step===1 && <button className="btn btn-primary" disabled={!empId} onClick={()=>setStep(2)}>Tiếp theo →</button>}
        {step===2 && <button className="btn btn-primary" disabled={selAssets.length===0} onClick={()=>setStep(3)}>Tiếp theo →</button>}
        {step===3 && <button className="btn btn-success" onClick={()=>setShowReceipt(true)}>✅ Xác nhận & In phiếu</button>}
      </>}>
      <Steps current={step} labels={["Chọn nhân sự","Chọn tài sản","Xác nhận"]} />
      {step===1 && (
        <div>
          <div className="fg"><label className="flbl">Nhân viên<span>*</span></label>
            <select className="fsl" value={empId} onChange={e=>setEmpId(e.target.value)}>
              <option value="">-- Chọn nhân viên --</option>
              {employees.map(e=><option key={e.id} value={e.id}>{e.name} — {e.department}</option>)}
            </select>
          </div>
          {emp && (
            <div style={{background:"var(--s2)",borderRadius:10,padding:14,border:"1px solid var(--b2)"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                <div style={{width:40,height:40,borderRadius:"50%",background:"linear-gradient(135deg,var(--accent),var(--accent2))",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,color:"#fff",fontSize:13}}>{emp.avatar}</div>
                <div><div style={{fontWeight:700}}>{emp.name}</div><div style={{fontSize:11,color:"var(--text3)"}}>{emp.position} · {emp.department}</div></div>
              </div>
              <div style={{fontSize:10,color:"var(--text3)",marginBottom:5}}>Tài sản hiện có:</div>
              {assets.filter(a=>a.assigned_to===emp.id).length===0
                ? <div style={{fontSize:11,color:"var(--text3)",fontStyle:"italic"}}>Chưa có tài sản nào</div>
                : assets.filter(a=>a.assigned_to===emp.id).map(a=>(
                  <div key={a.id} className="asset-mini">
                    <div className="asset-mini-icon">{catIcon(a.category)}</div>
                    <div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{a.serial}</div></div>
                    <Badge status="assigned" />
                  </div>
                ))
              }
            </div>
          )}
        </div>
      )}
      {step===2 && (
        <div>
          <div style={{fontSize:11,color:"var(--text2)",marginBottom:10}}>Chọn tài sản cấp cho <strong>{emp?.name}</strong>:</div>
          {selAssets.length>0 && <div style={{marginBottom:10}}>{chosen.map(a=><span key={a.id} className="atag">{catIcon(a.category)} {a.name} <span onClick={()=>toggle(a.id)} style={{cursor:"pointer",color:"var(--red)",marginLeft:2}}>×</span></span>)}</div>}
          <div style={{maxHeight:280,overflowY:"auto"}}>
            {available.map(a=>(
              <div key={a.id} className="asset-mini" onClick={()=>toggle(a.id)} style={{cursor:"pointer",borderColor:selAssets.includes(a.id)?"var(--accent)":undefined,background:selAssets.includes(a.id)?"rgba(79,142,247,.07)":undefined}}>
                <div style={{width:16,height:16,borderRadius:3,border:`2px solid ${selAssets.includes(a.id)?"var(--accent)":"var(--b2)"}`,background:selAssets.includes(a.id)?"var(--accent)":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                  {selAssets.includes(a.id)&&<span style={{color:"#fff",fontSize:9}}>✓</span>}
                </div>
                <div className="asset-mini-icon">{catIcon(a.category)}</div>
                <div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{a.brand} · {a.serial}</div></div>
                <div style={{textAlign:"right"}}><div className="price">{fmtPrice(a.purchase_price)}</div><Badge status="available" /></div>
              </div>
            ))}
          </div>
          <div className="fg" style={{marginTop:10}}><label className="flbl">Ghi chú</label><textarea className="fta" value={note} onChange={e=>setNote(e.target.value)} placeholder="Lý do, điều kiện..." /></div>
        </div>
      )}
      {step===3 && emp && (
        <div>
          <div style={{background:"var(--s2)",borderRadius:10,padding:13,marginBottom:12}}>
            <div style={{fontSize:10,color:"var(--text3)",marginBottom:5,fontWeight:700,textTransform:"uppercase"}}>Người nhận</div>
            <div style={{fontWeight:700}}>{emp.name}</div><div style={{fontSize:11,color:"var(--text3)"}}>{emp.position} · {emp.department}</div>
          </div>
          <div style={{fontSize:10,color:"var(--text3)",marginBottom:8,fontWeight:700,textTransform:"uppercase"}}>Tài sản bàn giao ({chosen.length})</div>
          {chosen.map((a,i)=>(
            <div key={a.id} className="asset-mini">
              <span style={{fontSize:12,color:"var(--text3)",fontWeight:700,width:18}}>{i+1}</span>
              <div className="asset-mini-icon">{catIcon(a.category)}</div>
              <div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{a.serial}</div></div>
              <span className="price">{fmtPrice(a.purchase_price)}</span>
            </div>
          ))}
          <div style={{display:"flex",justifyContent:"space-between",background:"rgba(16,185,129,.07)",border:"1px solid rgba(16,185,129,.2)",borderRadius:8,padding:"9px 13px",marginTop:10}}>
            <span style={{fontWeight:600,fontSize:12}}>Tổng giá trị</span>
            <span style={{fontWeight:800,color:"var(--green)"}}>{fmtPrice(chosen.reduce((s,a)=>s+(a.purchase_price||0),0))}</span>
          </div>
        </div>
      )}
    </Modal>
  );
}

function DashboardPage({ employees, assets, purchase, creds, onNav }) {
  const assigned = assets.filter(a=>a.status==="assigned").length;
  const available = assets.filter(a=>a.status==="available").length;
  const pending = purchase.filter(p=>p.status==="pending").length;
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card blue"><div className="stat-icon">🖥️</div><div className="stat-label">Tổng tài sản</div><div className="stat-num">{assets.length}</div></div>
        <div className="stat-card green"><div className="stat-icon">✅</div><div className="stat-label">Đang sử dụng</div><div className="stat-num">{assigned}</div></div>
        <div className="stat-card yellow"><div className="stat-icon">📦</div><div className="stat-label">Sẵn sàng cấp</div><div className="stat-num">{available}</div></div>
        <div className="stat-card red"><div className="stat-icon">🔐</div><div className="stat-label">Credentials</div><div className="stat-num">{creds.length}</div></div>
      </div>
      <div className="g2" style={{gap:14}}>
        <div className="card">
          <div className="card-hd"><div><div className="card-title">Tài sản gần đây</div></div><button className="btn btn-sm btn-ghost" onClick={()=>onNav("assets")}>Tất cả</button></div>
          {assets.slice(0,5).map(a=>(
            <div key={a.id} className="asset-mini">
              <div className="asset-mini-icon">{catIcon(a.category)}</div>
              <div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{a.brand}</div></div>
              <Badge status={a.status} />
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-hd"><div><div className="card-title">Yêu cầu mua sắm</div><div className="card-sub">{pending} chờ duyệt</div></div><button className="btn btn-sm btn-ghost" onClick={()=>onNav("purchase")}>Tất cả</button></div>
          {purchase.map(pr=>(
            <div key={pr.id} style={{display:"flex",alignItems:"center",gap:8,padding:"9px 0",borderBottom:"1px solid var(--b1)"}}>
              <div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{pr.title}</div><div style={{fontSize:10,color:"var(--text3)"}}>{fmtDate(pr.created_at)} · {fmtPrice(pr.total)}</div></div>
              <Badge status={pr.status} />
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{marginTop:14}}>
        <div className="card-hd"><div className="card-title">Nhân sự & Tài sản</div><button className="btn btn-sm btn-primary" onClick={()=>onNav("assign")}>+ Cấp phát</button></div>
        <div className="tbl-wrap"><table>
          <thead><tr><th>Nhân viên</th><th>Phòng ban</th><th>Thiết bị</th><th>Giá trị</th></tr></thead>
          <tbody>{employees.map(e=>{
            const ea=assets.filter(a=>a.assigned_to===e.id);
            return <tr key={e.id}>
              <td><div className="emp-chip"><div className="emp-av">{e.avatar}</div><span style={{fontSize:11,fontWeight:500}}>{e.name}</span></div></td>
              <td style={{fontSize:11,color:"var(--text2)"}}>{e.department}</td>
              <td>{ea.length===0?<span style={{color:"var(--text3)",fontSize:11}}>—</span>:ea.map(a=><span key={a.id} className="atag">{catIcon(a.category)} {a.name}</span>)}</td>
              <td className="price">{ea.length>0?fmtPrice(ea.reduce((s,a)=>s+(a.purchase_price||0),0)):"—"}</td>
            </tr>;
          })}</tbody>
        </table></div>
      </div>
    </div>
  );
}

function AssetsPage({ employees, assets, setAssets }) {
  const [filter,setFilter]=useState("all");
  const [search,setSearch]=useState("");
  const [showDetail,setShowDetail]=useState(null);
  const filtered=assets.filter(a=>(filter==="all"||a.status===filter)&&(a.name.toLowerCase().includes(search.toLowerCase())||a.serial?.toLowerCase().includes(search.toLowerCase())));
  return (
    <div>
      <div className="filter-bar">
        {[["all","Tất cả"],["available","Sẵn sàng"],["assigned","Đã cấp"],["maintenance","Bảo trì"]].map(([v,l])=><button key={v} className={`fchip ${filter===v?"active":""}`} onClick={()=>setFilter(v)}>{l}</button>)}
        <div style={{marginLeft:"auto"}}><div className="search-box"><span style={{color:"var(--text3)"}}>🔍</span><input placeholder="Tìm..." value={search} onChange={e=>setSearch(e.target.value)} /></div></div>
      </div>
      <div className="card">
        <div className="tbl-wrap"><table>
          <thead><tr><th>Thiết bị</th><th>Serial</th><th>Ngày mua</th><th>Giá trị</th><th>Trạng thái</th><th>Người dùng</th><th></th></tr></thead>
          <tbody>{filtered.map(a=>{
            const emp=a.assigned_to?getEmp(employees,a.assigned_to):null;
            return <tr key={a.id}>
              <td><div style={{display:"flex",alignItems:"center",gap:7}}>
                <div style={{width:26,height:26,borderRadius:6,background:"var(--s3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12}}>{catIcon(a.category)}</div>
                <div><div style={{fontWeight:600,fontSize:11}}>{a.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{a.brand}</div></div>
              </div></td>
              <td><span className="mono">{a.serial}</span></td>
              <td style={{fontSize:11,color:"var(--text2)"}}>{fmtDate(a.purchase_date)}</td>
              <td className="price">{fmtPrice(a.purchase_price)}</td>
              <td><Badge status={a.status} /></td>
              <td>{emp?<div className="emp-chip"><div className="emp-av">{emp.avatar}</div><span style={{fontSize:11}}>{emp.name}</span></div>:<span style={{color:"var(--text3)",fontSize:11}}>—</span>}</td>
              <td><button className="btn btn-xs btn-ghost" onClick={()=>setShowDetail(a)}>Chi tiết</button></td>
            </tr>;
          })}</tbody>
        </table></div>
      </div>
      {showDetail && (
        <Modal title={showDetail.name} size="md" onClose={()=>setShowDetail(null)} footer={<button className="btn btn-secondary" onClick={()=>setShowDetail(null)}>Đóng</button>}>
          <div style={{display:"flex",gap:12,marginBottom:16}}>
            <div style={{width:52,height:52,borderRadius:12,background:"linear-gradient(135deg,rgba(79,142,247,.15),rgba(108,99,255,.15))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26}}>{catIcon(showDetail.category)}</div>
            <div><div style={{fontFamily:"var(--display)",fontSize:15,fontWeight:800}}>{showDetail.name}</div><div style={{fontSize:11,color:"var(--text2)"}}>{showDetail.brand} · {showDetail.model}</div><div style={{marginTop:5}}><Badge status={showDetail.status} /></div></div>
          </div>
          <hr className="divider" />
          {[["ID",showDetail.id],["Serial",showDetail.serial],["Ngày mua",fmtDate(showDetail.purchase_date)],["Giá mua",fmtPrice(showDetail.purchase_price)],["Bảo hành đến",fmtDate(showDetail.warranty_expiry)]].map(([l,v])=>(
            <div key={l} className="info-row"><span className="info-lbl">{l}</span><span className="info-val mono">{v}</span></div>
          ))}
        </Modal>
      )}
    </div>
  );
}

function PurchasePage({ purchase, setPurchase }) {
  const [filter,setFilter]=useState("all");
  const [showCreate,setShowCreate]=useState(false);
  const [title,setTitle]=useState(""); const [items,setItems]=useState([{name:"",qty:1,est_price:0}]); const [note,setNote]=useState("");
  const filtered=purchase.filter(p=>filter==="all"||p.status===filter);
  const total=items.reduce((s,i)=>s+(Number(i.qty)*Number(i.est_price)),0);
  const addItem=()=>setItems(prev=>[...prev,{name:"",qty:1,est_price:0}]);
  const upItem=(i,k,v)=>setItems(prev=>prev.map((x,idx)=>idx===i?{...x,[k]:v}:x));
  const submit=(status)=>{
    setPurchase(prev=>[{id:`PR${Date.now()}`,title,items,status,created_at:new Date().toISOString().slice(0,10),total,note},...prev]);
    setShowCreate(false); setTitle(""); setItems([{name:"",qty:1,est_price:0}]); setNote("");
  };
  return (
    <div>
      <div className="filter-bar">
        {[["all","Tất cả"],["draft","Nháp"],["pending","Chờ duyệt"],["approved","Đã duyệt"]].map(([v,l])=><button key={v} className={`fchip ${filter===v?"active":""}`} onClick={()=>setFilter(v)}>{l}</button>)}
        <button className="btn btn-primary" style={{marginLeft:"auto"}} onClick={()=>setShowCreate(true)}>+ Tạo yêu cầu</button>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {filtered.map(pr=>(
          <div key={pr.id} className="card" style={{padding:"14px 18px"}}>
            <div style={{display:"flex",alignItems:"flex-start",gap:12}}>
              <div style={{width:36,height:36,borderRadius:9,background:"linear-gradient(135deg,rgba(79,142,247,.12),rgba(108,99,255,.12))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0}}>🛒</div>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                  <span style={{fontWeight:700,fontSize:12}}>{pr.title}</span><Badge status={pr.status} />
                  <span className="mono" style={{fontSize:9,color:"var(--text3)"}}>{pr.id}</span>
                </div>
                <div style={{marginTop:6,display:"flex",gap:12}}>
                  <span style={{fontSize:10,color:"var(--text3)"}}>📅 {fmtDate(pr.created_at)}</span>
                  <span style={{fontSize:11,color:"var(--text2)",fontWeight:600}}>{fmtPrice(pr.total)}</span>
                </div>
                <div style={{marginTop:8,display:"flex",gap:6,flexWrap:"wrap"}}>
                  {pr.items.map((it,i)=><span key={i} className="atag">📦 {it.name} × {it.qty}</span>)}
                </div>
                {pr.note&&<div style={{marginTop:6,fontSize:10,color:"var(--text2)",fontStyle:"italic"}}>"{pr.note}"</div>}
              </div>
              <div style={{display:"flex",gap:6,flexShrink:0}}>
                {pr.status==="pending"&&<><button className="btn btn-xs btn-success" onClick={()=>setPurchase(prev=>prev.map(p=>p.id===pr.id?{...p,status:"approved"}:p))}>✓ Duyệt</button><button className="btn btn-xs btn-danger">✗</button></>}
                {pr.status==="draft"&&<button className="btn btn-xs btn-primary" onClick={()=>setPurchase(prev=>prev.map(p=>p.id===pr.id?{...p,status:"pending"}:p))}>📤 Gửi</button>}
                {pr.status==="approved"&&<button className="btn btn-xs btn-secondary">🏷️ Nhập kho</button>}
              </div>
            </div>
          </div>
        ))}
      </div>
      {showCreate && (
        <Modal title="Tạo yêu cầu mua thiết bị" size="lg" onClose={()=>setShowCreate(false)}
          footer={<><button className="btn btn-ghost" onClick={()=>setShowCreate(false)}>Hủy</button><button className="btn btn-secondary" onClick={()=>submit("draft")}>Lưu nháp</button><button className="btn btn-primary" disabled={!title} onClick={()=>submit("pending")}>📤 Gửi duyệt</button></>}>
          <div className="fg"><label className="flbl">Tiêu đề<span>*</span></label><input className="fi" value={title} onChange={e=>setTitle(e.target.value)} placeholder="VD: Mua laptop cho team QA Q2/2025" /></div>
          <div style={{marginBottom:12}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}><label className="flbl" style={{margin:0}}>Danh sách thiết bị</label><button className="btn btn-xs btn-secondary" onClick={addItem}>+ Thêm</button></div>
            {items.map((it,i)=>(
              <div key={i} style={{display:"grid",gridTemplateColumns:"1fr 54px 130px 24px",gap:6,marginBottom:6}}>
                <input className="fi" value={it.name} onChange={e=>upItem(i,"name",e.target.value)} placeholder="Tên thiết bị" />
                <input className="fi" type="number" value={it.qty} onChange={e=>upItem(i,"qty",e.target.value)} min={1} style={{textAlign:"center"}} />
                <input className="fi" type="number" value={it.est_price} onChange={e=>upItem(i,"est_price",e.target.value)} placeholder="Đơn giá" />
                <button className="icon-btn" onClick={()=>setItems(prev=>prev.filter((_,idx)=>idx!==i))} style={{color:"var(--red)"}}>×</button>
              </div>
            ))}
          </div>
          {total>0&&<div style={{background:"var(--s2)",borderRadius:7,padding:"8px 12px",marginBottom:10,display:"flex",justifyContent:"space-between",border:"1px solid var(--b1)"}}><span style={{fontSize:11,color:"var(--text2)"}}>Tổng dự kiến</span><span style={{fontWeight:700,fontFamily:"var(--mono)"}}>{fmtPrice(total)}</span></div>}
          <div className="fg"><label className="flbl">Ghi chú</label><textarea className="fta" value={note} onChange={e=>setNote(e.target.value)} placeholder="Lý do, yêu cầu kỹ thuật..." /></div>
        </Modal>
      )}
    </div>
  );
}

function AssignPage({ employees, assets, setAssets, showAssignModal, setShowAssignModal }) {
  const [showReceipt, setShowReceipt] = useState(null);
  const handleAssign = (empId, assetIds, note) => {
    setAssets(prev => prev.map(a => assetIds.includes(a.id) ? {...a, status:"assigned", assigned_to:empId} : a));
  };
  return (
    <div>
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:14}}>
        <button className="btn btn-primary" onClick={()=>setShowAssignModal(true)}>+ Cấp phát tài sản</button>
      </div>
      <div className="card">
        <div className="card-hd"><div className="card-title">Danh sách cấp phát</div></div>
        <div className="tbl-wrap"><table>
          <thead><tr><th>Nhân viên</th><th>Phòng ban</th><th>Tài sản</th><th>Giá trị</th><th></th></tr></thead>
          <tbody>{employees.map(e=>{
            const ea=assets.filter(a=>a.assigned_to===e.id);
            if(!ea.length) return null;
            return <tr key={e.id}>
              <td><div style={{display:"flex",alignItems:"center",gap:7}}>
                <div style={{width:30,height:30,borderRadius:"50%",background:"linear-gradient(135deg,var(--accent),var(--accent2))",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,color:"#fff",fontSize:10}}>{e.avatar}</div>
                <div><div style={{fontWeight:600,fontSize:11}}>{e.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{e.position}</div></div>
              </div></td>
              <td style={{fontSize:11,color:"var(--text2)"}}>{e.department}</td>
              <td><div style={{display:"flex",flexWrap:"wrap",gap:3}}>{ea.map(a=><span key={a.id} className="atag">{catIcon(a.category)} {a.name}</span>)}</div></td>
              <td className="price">{fmtPrice(ea.reduce((s,a)=>s+(a.purchase_price||0),0))}</td>
              <td><button className="btn btn-xs btn-secondary" onClick={()=>setShowReceipt({emp:e,assets:ea})}>🖨️ In phiếu</button></td>
            </tr>;
          })}</tbody>
        </table></div>
      </div>
      {showAssignModal && <AssignModal employees={employees} assets={assets} onClose={()=>setShowAssignModal(false)} onSuccess={handleAssign} />}
      {showReceipt && <PrintReceiptModal employee={showReceipt.emp} assets={showReceipt.assets} onClose={()=>setShowReceipt(null)} />}
    </div>
  );
}

function EmployeePage({ employees, assets }) {
  const [sel, setSel] = useState(null);
  const [showReceipt, setShowReceipt] = useState(null);
  return (
    <div className="g2" style={{gap:14,alignItems:"flex-start"}}>
      <div className="card" style={{padding:0}}>
        <div style={{padding:"14px 18px",borderBottom:"1px solid var(--b1)"}}><div className="card-title">Nhân sự ({employees.length})</div></div>
        {employees.map(e=>{
          const cnt=assets.filter(a=>a.assigned_to===e.id).length;
          return <div key={e.id} onClick={()=>setSel(e)} style={{display:"flex",alignItems:"center",gap:10,padding:"11px 18px",cursor:"pointer",borderBottom:"1px solid var(--b1)",background:sel?.id===e.id?"var(--s3)":undefined,borderLeft:sel?.id===e.id?"2px solid var(--accent)":"2px solid transparent"}}>
            <div style={{width:34,height:34,borderRadius:"50%",background:"linear-gradient(135deg,var(--accent),var(--accent2))",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,color:"#fff",fontSize:11,flexShrink:0}}>{e.avatar}</div>
            <div style={{flex:1}}><div style={{fontWeight:600,fontSize:12}}>{e.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{e.department}</div></div>
            <div style={{background:"var(--s3)",borderRadius:12,padding:"2px 7px",fontSize:10,fontWeight:600}}>{cnt}</div>
          </div>;
        })}
      </div>
      <div>
        {sel ? (
          <div className="card">
            <div style={{display:"flex",alignItems:"center",gap:11,marginBottom:16}}>
              <div style={{width:46,height:46,borderRadius:"50%",background:"linear-gradient(135deg,var(--accent),var(--accent2))",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,color:"#fff",fontSize:14}}>{sel.avatar}</div>
              <div><div style={{fontFamily:"var(--display)",fontSize:14,fontWeight:800}}>{sel.name}</div><div style={{fontSize:11,color:"var(--text2)"}}>{sel.position} · {sel.department}</div></div>
            </div>
            <hr className="divider" />
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div className="sec-title">Tài sản sở hữu</div>
              {assets.filter(a=>a.assigned_to===sel.id).length>0&&<button className="btn btn-xs btn-secondary" onClick={()=>setShowReceipt({emp:sel,assets:assets.filter(a=>a.assigned_to===sel.id)})}>🖨️ In phiếu</button>}
            </div>
            {assets.filter(a=>a.assigned_to===sel.id).length===0
              ? <div className="empty"><div className="ei">📦</div><div style={{fontSize:12,fontWeight:600}}>Chưa có tài sản</div></div>
              : assets.filter(a=>a.assigned_to===sel.id).map(a=>(
                <div key={a.id} className="asset-mini">
                  <div className="asset-mini-icon">{catIcon(a.category)}</div>
                  <div style={{flex:1}}><div style={{fontSize:11,fontWeight:600}}>{a.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{a.serial}</div></div>
                  <span className="price">{fmtPrice(a.purchase_price)}</span>
                </div>
              ))
            }
            {assets.filter(a=>a.assigned_to===sel.id).length>0&&(
              <div style={{display:"flex",justifyContent:"space-between",marginTop:10,fontSize:12}}>
                <span style={{color:"var(--text2)"}}>Tổng giá trị</span>
                <span style={{fontWeight:800,fontFamily:"var(--mono)"}}>{fmtPrice(assets.filter(a=>a.assigned_to===sel.id).reduce((s,a)=>s+(a.purchase_price||0),0))}</span>
              </div>
            )}
          </div>
        ) : <div className="card"><div className="empty"><div className="ei">👤</div><div style={{fontSize:12,fontWeight:600}}>Chọn nhân viên</div></div></div>}
      </div>
      {showReceipt && <PrintReceiptModal employee={showReceipt.emp} assets={showReceipt.assets} onClose={()=>setShowReceipt(null)} />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CREDENTIAL VAULT
// ═══════════════════════════════════════════════════════════════════════════
function FieldRow({ field, onCopy }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard.writeText(field.value).catch(()=>{}); setCopied(true); onCopy&&onCopy(field.label); setTimeout(()=>setCopied(false),1500); };
  return (
    <div className="field-row">
      <div className="field-lbl-cell">{field.label}</div>
      <div className="field-val-cell" style={{overflow:"hidden"}}>
        {field.secret&&!revealed
          ? <span style={{letterSpacing:3,fontSize:14,color:"var(--text3)"}}>{"●".repeat(Math.min(field.value?.length||10,18))}</span>
          : field.type==="textarea"
            ? <span style={{fontFamily:"var(--mono)",fontSize:10,color:"var(--text2)",whiteSpace:"pre-wrap",wordBreak:"break-all",lineHeight:1.5}}>{field.value}</span>
            : <span style={{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",display:"block",width:"100%"}}>{field.value}</span>}
      </div>
      <div className="field-act-cell">
        {field.secret&&<button className="icon-btn" onClick={()=>setRevealed(r=>!r)}>{revealed?"🙈":"👁"}</button>}
        <button className={`icon-btn ${copied?"ok":""}`} onClick={copy}>{copied?"✓":"📋"}</button>
      </div>
    </div>
  );
}

function CredDetail({ cred, employees, assets, onEdit, onDelete }) {
  const [toast, setToast] = useState(null);
  const cat = getCat(cred.category);
  const linkedA = cred.linked_asset ? getAst(assets, cred.linked_asset) : null;
  const linkedE = cred.linked_employee ? getEmp(employees, cred.linked_employee) : null;
  const expW = cred.expiry && isExpiringSoon(cred.expiry);
  const expD = cred.expiry && isExpired(cred.expiry);
  return (
    <div className="cred-detail">
      <div className="detail-hd">
        <div className="dh-icon" style={{background:`${cat.color}18`}}>{cat.icon}</div>
        <div style={{flex:1,minWidth:0}}>
          <div className="dh-name">{cred.name}</div>
          <div style={{fontSize:11,color:"var(--text2)",marginTop:2}}>{cred.description}</div>
          <div className="dh-tags">
            <span className="tag-chip" style={{background:`${cat.color}18`,color:cat.color,borderColor:`${cat.color}30`}}>{cat.label}</span>
            {cred.tags.map(t=><span key={t} className="tag-chip">{t}</span>)}
            {expD&&<span style={{fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:20,background:"rgba(239,68,68,.12)",color:"var(--red)"}}>🔴 HẾT HẠN</span>}
            {expW&&!expD&&<span style={{fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:20,background:"rgba(245,158,11,.12)",color:"var(--yellow)"}}>⚠ Sắp hết hạn</span>}
          </div>
        </div>
        <div style={{display:"flex",gap:6,flexShrink:0}}>
          <button className="btn btn-sm btn-secondary" onClick={onEdit}>✏️ Sửa</button>
          <button className="btn btn-sm btn-danger" onClick={onDelete}>🗑</button>
        </div>
      </div>
      <div className="detail-body">
        <div className="str-section">
          <span style={{fontSize:11,fontWeight:600,minWidth:80}}>Độ mạnh</span>
          <div className="str-bar-full"><div className="str-bar-fill" style={{width:`${cred.strength}%`,background:sColor(cred.strength)}} /></div>
          <span style={{fontFamily:"var(--mono)",fontSize:12,color:sColor(cred.strength),fontWeight:500}}>{cred.strength}%</span>
          <span style={{fontSize:11,fontWeight:700,color:sColor(cred.strength)}}>{sLabel(cred.strength)}</span>
        </div>
        <div style={{marginBottom:16}}><div className="sec-title">🔑 Thông tin đăng nhập</div>{cred.fields.map(f=><FieldRow key={f.id} field={f} onCopy={l=>setToast(`Đã copy ${l}`)} />)}</div>
        <div className="sec-title">ℹ️ Thông tin quản lý</div>
        <div className="g2" style={{marginBottom:14}}>
          <div className="meta-card"><div className="meta-lbl">Tạo lúc</div><div className="meta-val">{fmtDate(cred.created_at)}</div></div>
          <div className="meta-card"><div className="meta-lbl">Cập nhật</div><div className="meta-val">{fmtDate(cred.updated_at)}</div></div>
          <div className="meta-card"><div className="meta-lbl">Người tạo</div><div className="meta-val">{cred.created_by}</div></div>
          <div className="meta-card"><div className="meta-lbl">Hết hạn</div><div className="meta-val" style={{color:expD?"var(--red)":expW?"var(--yellow)":undefined}}>{cred.expiry?fmtDate(cred.expiry):"Không giới hạn"}</div></div>
        </div>
        {(linkedA||linkedE)&&<><hr className="divider" /><div className="sec-title">🔗 Liên kết</div>
          {linkedA&&<div className="linked-item"><span style={{fontSize:16}}>💻</span><div><div style={{fontSize:11,fontWeight:600}}>{linkedA.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{linkedA.serial}</div></div></div>}
          {linkedE&&<div className="linked-item"><div style={{width:26,height:26,borderRadius:"50%",background:"linear-gradient(135deg,var(--accent),var(--accent2))",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,color:"#fff",fontSize:9}}>{linkedE.avatar}</div><div><div style={{fontSize:11,fontWeight:600}}>{linkedE.name}</div><div style={{fontSize:10,color:"var(--text3)"}}>{linkedE.department}</div></div></div>}
        </>}
      </div>
      {toast&&<Toast msg={toast} onDone={()=>setToast(null)} />}
    </div>
  );
}

function CredFormModal({ initial, employees, assets, onClose, onSave }) {
  const isEdit = !!initial;
  const [step, setStep] = useState(isEdit?2:1);
  const [catId, setCatId] = useState(initial?.category||"");
  const [name, setName] = useState(initial?.name||"");
  const [desc, setDesc] = useState(initial?.description||"");
  const [tags, setTags] = useState(initial?.tags?.join(", ")||"");
  const [expiry, setExpiry] = useState(initial?.expiry||"");
  const [linkedA, setLinkedA] = useState(initial?.linked_asset||"");
  const [linkedE, setLinkedE] = useState(initial?.linked_employee||"");
  const [fields, setFields] = useState(initial?.fields?initial.fields.map((f,i)=>({...f,_id:i})):[]);
  const [genP, setGenP] = useState(""); const [showGen, setShowGen] = useState(false);

  const applyTpl = cid => { setCatId(cid); setFields((CRED_TEMPLATES[cid]||[]).map((f,i)=>({...f,_id:i}))); setStep(2); };
  const addField = () => setFields(prev=>[...prev,{_id:Date.now(),type:"text",label:"",secret:false,value:""}]);
  const rmField  = id => setFields(prev=>prev.filter(f=>f._id!==id));
  const upField  = (id,k,v) => setFields(prev=>prev.map(f=>f._id===id?{...f,[k]:v}:f));
  useEffect(()=>{ if(showGen) setGenP(genPass()); },[showGen]);

  const pwFields = fields.filter(f=>f.type==="password"&&f.value);
  const overallStr = pwFields.length ? Math.round(pwFields.reduce((s,f)=>s+calcStr(f.value),0)/pwFields.length) : 0;

  const handleSave = () => {
    onSave({
      id:initial?.id||`CR${Date.now()}`, category:catId, name, description:desc,
      tags:tags.split(",").map(t=>t.trim()).filter(Boolean),
      expiry:expiry||null,
      fields:fields.map((f,i)=>({id:`f${i+1}`,type:f.type,label:f.label,value:f.value,secret:f.secret||f.type==="password"})),
      linked_asset:linkedA||null, linked_employee:linkedE||null,
      created_at:initial?.created_at||new Date().toISOString().slice(0,10),
      updated_at:new Date().toISOString().slice(0,10),
      created_by:"IT Admin", strength:overallStr||initial?.strength||0,
    });
    onClose();
  };

  return (
    <Modal title={isEdit?"Chỉnh sửa credential":"Thêm credential mới"} size="lg" onClose={onClose}
      footer={<>
        {step===2&&!isEdit&&<button className="btn btn-ghost" onClick={()=>setStep(1)}>← Đổi loại</button>}
        <button className="btn btn-ghost" onClick={onClose}>Hủy</button>
        {step===2&&<button className="btn btn-primary" disabled={!name||!catId} onClick={handleSave}>{isEdit?"💾 Lưu":"✅ Tạo"}</button>}
      </>}>
      {step===1&&!isEdit&&(
        <div><div style={{fontSize:11,color:"var(--text2)",marginBottom:12}}>Chọn loại:</div>
          <div className="cat-grid">{CRED_CATS.map(cat=><div key={cat.id} className={`cat-card ${catId===cat.id?"sel":""}`} onClick={()=>applyTpl(cat.id)}><div style={{fontSize:20,marginBottom:4}}>{cat.icon}</div><div style={{fontSize:10,fontWeight:600,color:"var(--text2)"}}>{cat.label}</div></div>)}</div>
        </div>
      )}
      {step===2&&(
        <div>
          <div className="g2" style={{marginBottom:0}}>
            <div className="fg"><label className="flbl">Tên<span>*</span></label><input className="fi" value={name} onChange={e=>setName(e.target.value)} placeholder="VD: Production Server #1" /></div>
            <div className="fg"><label className="flbl">Loại</label>
              <select className="fsl" value={catId} onChange={e=>applyTpl(e.target.value)}>
                {CRED_CATS.map(c=><option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
              </select>
            </div>
          </div>
          <div className="fg"><label className="flbl">Mô tả</label><input className="fi" value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Mô tả ngắn..." /></div>
          <div className="g3" style={{marginBottom:0}}>
            <div className="fg"><label className="flbl">Tags</label><input className="fi" value={tags} onChange={e=>setTags(e.target.value)} placeholder="tag1, tag2" /></div>
            <div className="fg"><label className="flbl">Hết hạn</label><input className="fi" type="date" value={expiry} onChange={e=>setExpiry(e.target.value)} /></div>
            <div className="fg"><label className="flbl">Liên kết tài sản</label>
              <select className="fsl" value={linkedA} onChange={e=>setLinkedA(e.target.value)}>
                <option value="">-- Không --</option>
                {assets.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div className="fg"><label className="flbl">Liên kết nhân viên</label>
            <select className="fsl" value={linkedE} onChange={e=>setLinkedE(e.target.value)}>
              <option value="">-- Không --</option>
              {employees.map(e=><option key={e.id} value={e.id}>{e.name} — {e.department}</option>)}
            </select>
          </div>
          <hr className="divider" />
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
            <div className="sec-title" style={{margin:0}}>🔑 Thông tin đăng nhập</div>
            <div style={{display:"flex",gap:5}}><button className="btn btn-xs btn-secondary" onClick={()=>setShowGen(s=>!s)}>🎲 Tạo pass</button><button className="btn btn-xs btn-secondary" onClick={addField}>+ Field</button></div>
          </div>
          {showGen&&(
            <div style={{background:"var(--s3)",border:"1px solid var(--b2)",borderRadius:8,padding:11,marginBottom:10}}>
              <div style={{display:"flex",gap:7,alignItems:"center",marginBottom:6}}>
                <div className="pass-preview">{genP}</div>
                <button className="btn btn-xs btn-secondary" onClick={()=>setGenP(genPass())}>🔄</button>
                <button className="btn btn-xs btn-primary" onClick={()=>navigator.clipboard.writeText(genP).catch(()=>{})}>📋</button>
              </div>
              {genP&&<div style={{display:"flex",alignItems:"center",gap:7}}><div style={{flex:1,height:3,background:"var(--b2)",borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",width:`${calcStr(genP)}%`,background:sColor(calcStr(genP)),borderRadius:2}} /></div><span style={{fontSize:9,fontWeight:700,color:sColor(calcStr(genP))}}>{sLabel(calcStr(genP))}</span></div>}
            </div>
          )}
          <div style={{fontSize:9,color:"var(--text3)",display:"grid",gridTemplateColumns:"120px 1fr 82px 26px",gap:5,padding:"0 2px",marginBottom:5,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px"}}><span>Nhãn</span><span>Giá trị</span><span>Kiểu</span><span></span></div>
          {fields.map(f=>(
            <div key={f._id} className="dyn-row">
              <input className="fi" value={f.label} onChange={e=>upField(f._id,"label",e.target.value)} placeholder="Tên field" style={{fontSize:11}} />
              <input className="fi" value={f.value} onChange={e=>upField(f._id,"value",e.target.value)} placeholder="Giá trị..." style={{fontFamily:f.type==="password"||f.type==="textarea"?"var(--mono)":undefined,fontSize:11}} />
              <select className="fsl" value={f.type} onChange={e=>upField(f._id,"type",e.target.value)} style={{fontSize:11}}>
                {[["text","Text"],["password","Password"],["textarea","Textarea"],["url","URL"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}
              </select>
              <button className="icon-btn" onClick={()=>rmField(f._id)} style={{color:"var(--red)"}}>×</button>
            </div>
          ))}
          {overallStr>0&&<div style={{display:"flex",alignItems:"center",gap:7,marginTop:7}}><span style={{fontSize:10,color:"var(--text3)"}}>Sức mạnh tổng:</span><div style={{flex:1,height:3,background:"var(--b2)",borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",width:`${overallStr}%`,background:sColor(overallStr)}} /></div><span style={{fontSize:10,fontWeight:700,color:sColor(overallStr)}}>{overallStr}% · {sLabel(overallStr)}</span></div>}
        </div>
      )}
    </Modal>
  );
}

function VaultPage({ creds, setCreds, employees, assets }) {
  const [selCred, setSelCred] = useState(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [editCred, setEditCred] = useState(null);
  const [toast, setToast] = useState(null);

  const filtered = creds.filter(c =>
    (catFilter==="all"||c.category===catFilter) &&
    (c.name.toLowerCase().includes(search.toLowerCase())||c.tags?.some(t=>t.includes(search.toLowerCase())))
  );

  const handleSave = cred => {
    if(editCred) { setCreds(prev=>prev.map(c=>c.id===cred.id?cred:c)); if(selCred?.id===cred.id) setSelCred(cred); setToast("Đã cập nhật"); }
    else { setCreds(prev=>[...prev,cred]); setSelCred(cred); setToast("Đã tạo mới"); }
    setEditCred(null);
  };

  const handleDelete = id => { setCreds(prev=>prev.filter(c=>c.id!==id)); setSelCred(null); setToast("Đã xóa"); };

  const catCounts = {};
  CRED_CATS.forEach(c=>{ catCounts[c.id]=creds.filter(cr=>cr.category===c.id).length; });

  return (
    <div style={{display:"flex",gap:14,height:"100%",overflow:"hidden",margin:"-20px",padding:0}}>
      {/* Left: list */}
      <div className="cred-list-panel">
        <div className="clp-top">
          <div className="search-box" style={{marginBottom:8}}><span style={{color:"var(--text3)"}}>🔍</span><input placeholder="Tìm credential..." value={search} onChange={e=>setSearch(e.target.value)} />{search&&<button onClick={()=>setSearch("")} style={{background:"none",border:"none",cursor:"pointer",color:"var(--text3)",fontSize:12}}>×</button>}</div>
          <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
            <button className={`fchip-outline fchip ${catFilter==="all"?"active":""}`} onClick={()=>setCatFilter("all")} style={{fontSize:9.5,padding:"2px 8px"}}>All {creds.length}</button>
            {CRED_CATS.filter(c=>catCounts[c.id]>0).map(cat=>(
              <button key={cat.id} className={`fchip-outline fchip ${catFilter===cat.id?"active":""}`} onClick={()=>setCatFilter(cat.id)} style={{fontSize:9.5,padding:"2px 8px"}}>{cat.icon} {catCounts[cat.id]}</button>
            ))}
          </div>
        </div>
        <div className="cred-list">
          {filtered.map(c=>{
            const cat=getCat(c.category);
            return (
              <div key={c.id} className={`cred-item ${selCred?.id===c.id?"sel":""}`} onClick={()=>setSelCred(c)}>
                <div className="ci-hd">
                  <div className="ci-icon" style={{background:`${cat.color}18`}}>{cat.icon}</div>
                  <span className="ci-name">{c.name}</span>
                </div>
                <div style={{fontSize:10,color:"var(--text3)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.description}</div>
                <div className="ci-meta">
                  <div className="ci-sbar"><div className="ci-sfill" style={{width:`${c.strength}%`,background:sColor(c.strength)}} /></div>
                  <span style={{fontSize:9,color:sColor(c.strength),fontFamily:"var(--mono)"}}>{c.strength}%</span>
                  {c.tags.slice(0,2).map(t=><span key={t} className="ci-tag">{t}</span>)}
                  {isExpired(c.expiry)&&<span style={{fontSize:9,color:"var(--red)",fontWeight:700}}>🔴</span>}
                  {isExpiringSoon(c.expiry)&&!isExpired(c.expiry)&&<span style={{fontSize:9,color:"var(--yellow)",fontWeight:700}}>⚠</span>}
                </div>
              </div>
            );
          })}
          {filtered.length===0&&<div className="empty"><div className="ei">🔐</div><div style={{fontSize:11}}>Không có kết quả</div></div>}
        </div>
        <div style={{padding:10,borderTop:"1px solid var(--b1)"}}>
          <button className="btn btn-primary" style={{width:"100%",justifyContent:"center"}} onClick={()=>setShowCreate(true)}>+ Thêm credential</button>
        </div>
      </div>

      {/* Right: detail */}
      {selCred
        ? <CredDetail key={selCred.id} cred={selCred} employees={employees} assets={assets} onEdit={()=>setEditCred(selCred)} onDelete={()=>handleDelete(selCred.id)} />
        : <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:10,color:"var(--text3)"}}>
            <div style={{fontSize:44,opacity:.3}}>🔐</div>
            <div style={{fontFamily:"var(--display)",fontSize:15,color:"var(--text2)"}}>Chọn một credential</div>
            <div style={{fontSize:11}}>hoặc thêm mới bên trái</div>
          </div>
      }

      {(showCreate||editCred)&&<CredFormModal initial={editCred} employees={employees} assets={assets} onClose={()=>{setShowCreate(false);setEditCred(null);}} onSave={handleSave} />}
      {toast&&<Toast msg={toast} onDone={()=>setToast(null)} />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// IMPORT PAGE
// ═══════════════════════════════════════════════════════════════════════════
function parseCSVLine(line) {
  const res=[]; let cur="",inQ=false;
  for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(inQ&&line[i+1]==='"'){cur+='"';i++;}else inQ=!inQ;}else if(ch===","&&!inQ){res.push(cur.trim());cur="";}else cur+=ch;}
  res.push(cur.trim()); return res;
}
function rowToImportCred(row, colMap) {
  const g = k => (row[colMap[k]]||"").toString().trim();
  const errors=[];
  const category=g("category").toLowerCase(), name=g("name");
  if(!name) errors.push("Thiếu 'name'");
  if(!category) errors.push("Thiếu 'category'");
  else if(!CRED_CATS.map(c=>c.id).includes(category)) errors.push(`category sai: "${category}"`);
  const fields=[];
  for(let i=1;i<=6;i++){
    const lbl=g(`field${i}_label`), val=g(`field${i}_value`), sec=g(`field${i}_secret`).toUpperCase()==="TRUE";
    if(lbl&&val) fields.push({id:`f${i}`,type:sec?"password":"text",label:lbl,value:val,secret:sec});
  }
  const tags=g("tags")?g("tags").split(/[;,]/).map(t=>t.trim()).filter(Boolean):[];
  const pwF=fields.find(f=>f.secret&&f.value);
  const strength=pwF?calcStr(pwF.value):0;
  return {id:`IMP_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,category,name,description:g("description"),tags,expiry:g("expiry_date")||null,linked_asset:g("linked_asset_serial")||null,linked_employee:g("linked_employee_email")||null,fields,strength,created_at:new Date().toISOString().slice(0,10),updated_at:new Date().toISOString().slice(0,10),created_by:"Import",_errors:errors,_valid:errors.length===0&&name&&CRED_CATS.map(c=>c.id).includes(category)};
}
function parseCSVImport(text){
  const lines=text.split(/\r?\n/).filter(l=>l.trim());
  if(lines.length<2)return{rows:[],error:"File trống hoặc thiếu header"};
  const headers=parseCSVLine(lines[0]).map(h=>h.toLowerCase().replace(/\s*\*/g,"").replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,""));
  const colMap={}; headers.forEach((h,i)=>{colMap[h]=i;});
  if(!("category" in colMap)&&!("name" in colMap))return{rows:[],error:"Không tìm thấy cột 'category' hoặc 'name'"};
  const rows=lines.slice(1).filter(l=>l.trim()).map(l=>rowToImportCred(parseCSVLine(l),colMap));
  return{rows};
}
function parseJSONImport(text){
  let data; try{data=JSON.parse(text);}catch{return{rows:[],error:"JSON không hợp lệ"};}
  const arr=Array.isArray(data)?data:data.credentials||data.data||[];
  const rows=arr.map(obj=>{
    const colMap={},row=[];
    const KEYS=["category","name","description","tags","expiry_date","linked_asset_serial","linked_employee_email","field1_label","field1_value","field1_secret","field2_label","field2_value","field2_secret","field3_label","field3_value","field3_secret","field4_label","field4_value","field4_secret","field5_label","field5_value","field5_secret","field6_label","field6_value","field6_secret"];
    KEYS.forEach((k,i)=>{colMap[k]=i;row[i]=Array.isArray(obj[k])?obj[k].join(";"):(obj[k]||"");});
    if(obj.fields&&Array.isArray(obj.fields)){const c=rowToImportCred(row,colMap);c.fields=obj.fields.map((f,i)=>({id:`f${i+1}`,...f}));c.name=obj.name||c.name;c.category=obj.category||c.category;c._valid=!!c.name&&CRED_CATS.map(x=>x.id).includes(c.category);c._errors=c._valid?[]:["Thiếu name/category"];return c;}
    return rowToImportCred(row,colMap);
  });
  return{rows};
}
async function parseExcelImport(file){
  return new Promise(resolve=>{
    const r=new FileReader();
    r.onload=e=>{
      try{
        const XLSX=window.XLSX;
        if(!XLSX){resolve({rows:[],error:"SheetJS chưa tải. Thử lại sau."});return;}
        const wb=XLSX.read(e.target.result,{type:"binary"});
        const sn=wb.SheetNames.includes("Credentials")?"Credentials":wb.SheetNames[0];
        const ws=wb.Sheets[sn];
        const json=XLSX.utils.sheet_to_json(ws,{header:1,defval:""});
        let hi=-1;
        for(let i=0;i<Math.min(json.length,10);i++){const row=json[i].map(c=>String(c).toLowerCase().trim());if(row.includes("category")||row.includes("name *")||row.includes("name")){hi=i;break;}}
        if(hi===-1){resolve({rows:[],error:"Không tìm thấy header row"});return;}
        const headers=json[hi].map(h=>String(h).toLowerCase().trim().replace(/\s*\*/g,"").replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,""));
        const colMap={}; headers.forEach((h,i)=>{colMap[h]=i;});
        const rows=json.slice(hi+1).filter(r=>r.some(c=>c!=="")).map(r=>rowToImportCred(r.map(c=>String(c)),colMap));
        resolve({rows,sheetName:sn});
      }catch(err){resolve({rows:[],error:`Lỗi đọc Excel: ${err.message}`});}
    };
    r.readAsBinaryString(file);
  });
}

function downloadCSVTemplate(){
  const h="category,name,description,tags,expiry_date,linked_asset_serial,linked_employee_email,field1_label,field1_value,field1_secret,field2_label,field2_value,field2_secret,field3_label,field3_value,field3_secret,field4_label,field4_value,field4_secret";
  const rows=['server,Production Server #1,Ubuntu 22.04,production;ubuntu,2026-01-10,,,IP / Host,103.82.xx.xx,FALSE,Username,ubuntu,FALSE,Password,Sup3rS3cur3!@#,TRUE,Port SSH,22,FALSE','cloud,AWS Production,Amazon Web Services,aws;cloud,,,,Account ID,123456789012,FALSE,Root Email,aws@company.com,FALSE,Root Password,AwsR00t!2024#,TRUE,Access Key,AKIAEXAMPLE,FALSE','device,MacBook Pro - An,MBP 14 M3,macbook,,,an.nv@company.com,Serial,C02ZK1ABMD6T,FALSE,macOS User,anvn,FALSE,Login Pass,An@2024!mbp,TRUE,Apple ID,an.nv@company.com,FALSE','software,Adobe CC,License 5 seats,adobe;design,2026-03-01,,,Admin Email,adobe@company.com,FALSE,Password,AdobeCC!2024,TRUE,License Key,ADBE-XXXX,FALSE,Plan,CC for Teams,FALSE','domain,company.com - GoDaddy,Domain chinh,domain;godaddy,2026-08-15,,,Account,domain@company.com,FALSE,Password,GoDaddy!2025,TRUE,cPanel Pass,cPan3l!#,TRUE,WP Pass,Wordpress!2024,TRUE'];
  const blob=new Blob(["\uFEFF",[h,...rows].join("\n")],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="credential_template.csv"; a.click(); URL.revokeObjectURL(url);
}
function downloadJSONTemplate(){
  const s=[{category:"server",name:"Production Server #1",description:"Ubuntu 22.04",tags:["production","ubuntu"],expiry_date:"2026-01-10",field1_label:"IP / Host",field1_value:"103.82.xx.xx",field1_secret:"FALSE",field2_label:"Username",field2_value:"ubuntu",field2_secret:"FALSE",field3_label:"Password",field3_value:"Sup3rS3cur3!@#",field3_secret:"TRUE",field4_label:"Port SSH",field4_value:"22",field4_secret:"FALSE"},{category:"cloud",name:"AWS Production",description:"Amazon Web Services",tags:["aws","cloud"],field1_label:"Account ID",field1_value:"123456789012",field1_secret:"FALSE",field2_label:"Root Email",field2_value:"aws@company.com",field2_secret:"FALSE",field3_label:"Root Password",field3_value:"AwsR00t!2024#",field3_secret:"TRUE"}];
  const blob=new Blob([JSON.stringify(s,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="credential_template.json"; a.click(); URL.revokeObjectURL(url);
}

function ImportPage({ setCreds }) {
  const [step, setStep] = useState(1);
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [parseError, setParseError] = useState("");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState(""); const [pasteFmt, setPasteFmt] = useState("csv");
  const [toast, setToast] = useState(null);
  const fileRef = useRef();

  // Load SheetJS
  useEffect(()=>{ if(!window.XLSX&&!window._xlsxLoading){window._xlsxLoading=true;const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";document.head.appendChild(s);} },[]);

  const handleResult = ({rows:parsed,error,sheetName}) => {
    setParseError(""); if(error){setParseError(error);return;} if(!parsed?.length){setParseError("Không tìm thấy dữ liệu.");return;}
    setRows(parsed); setSelected(new Set(parsed.filter(r=>r._valid).map(r=>r.id))); setStep(2);
    if(sheetName) setToast(`Sheet "${sheetName}" — ${parsed.length} dòng`);
  };

  const handleFile = async file => {
    if(!file) return; setLoading(true); setFileName(file.name);
    const ext=file.name.split(".").pop().toLowerCase();
    if(ext==="csv"||ext==="txt") handleResult(parseCSVImport(await file.text()));
    else if(ext==="json") handleResult(parseJSONImport(await file.text()));
    else if(ext==="xlsx"||ext==="xls") handleResult(await parseExcelImport(file));
    else setParseError(`Không hỗ trợ .${ext}`);
    setLoading(false);
  };

  const validSel = rows.filter(r=>r._valid&&selected.has(r.id)).length;

  const doImport = () => {
    const toImport = rows.filter(r=>selected.has(r.id)).map(r=>{const {_valid,_errors,...clean}=r;return clean;});
    setCreds(prev=>[...prev,...toImport]);
    const byCat={};
    toImport.forEach(r=>{byCat[r.category]=(byCat[r.category]||0)+1;});
    setResult({count:toImport.length,byCat}); setStep(3);
  };

  const reset = () => { setStep(1);setRows([]);setSelected(new Set());setFileName("");setParseError("");setResult(null);setShowPaste(false);setPasteText(""); };

  return (
    <div>
      <div className="card">
        <div className="card-hd">
          <div><div className="card-title">📥 Import Credentials</div><div className="card-sub">Hỗ trợ Excel .xlsx · CSV · JSON</div></div>
          {step>1&&step<3&&<button className="btn btn-ghost btn-sm" onClick={reset}>← Làm lại</button>}
        </div>
        <Steps current={step} labels={["Tải file","Xem trước & kiểm tra","Import thành công"]} />

        {step===1&&(
          <div>
            {/* Templates */}
            <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".8px",color:"var(--text3)",marginBottom:9}}>📋 Tải file mẫu</div>
            <div className="tpl-section">
              {[["📊","Excel (.xlsx)","Có dropdown validation, hướng dẫn đầy đủ","KHUYẾN DÙNG","var(--green)",()=>setToast("File Excel mẫu — xem file đính kèm trong chat!")],["📄","CSV (.csv)","Dùng được với Google Sheets","DOWNLOAD","var(--accent)",downloadCSVTemplate],["{  }","JSON (.json)","Cho developer, tích hợp API","DOWNLOAD","#8B77FF",downloadJSONTemplate]].map(([icon,name,desc,badge,color,fn])=>(
                <div key={name} className="tpl-card" onClick={fn}>
                  <div style={{fontSize:20,flexShrink:0}}>{icon}</div>
                  <div><div style={{fontSize:11.5,fontWeight:700}}>{name}</div><div style={{fontSize:10,color:"var(--text2)",marginTop:2}}>{desc}</div><span style={{fontSize:9,fontWeight:700,padding:"1px 7px",borderRadius:4,background:`${color}18`,color,border:`1px solid ${color}30`,display:"inline-block",marginTop:5}}>{badge}</span></div>
                </div>
              ))}
            </div>
            {/* Drop zone */}
            <div className={`drop-zone ${dragging?"drag-over":""}`}
              onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)}
              onDrop={e=>{e.preventDefault();setDragging(false);const f=e.dataTransfer.files[0];if(f)handleFile(f);}}
              onClick={()=>fileRef.current?.click()}>
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv,.json,.txt" onChange={e=>e.target.files[0]&&handleFile(e.target.files[0])} onClick={e=>e.stopPropagation()} />
              {loading?<div><div style={{fontSize:32,marginBottom:10}}>⏳</div><div style={{fontWeight:700}}>Đang đọc file...</div></div>:<>
                <div style={{fontSize:36,marginBottom:10}}>📂</div>
                <div style={{fontFamily:"var(--display)",fontSize:15,fontWeight:700,marginBottom:5}}>Kéo thả file vào đây</div>
                <div style={{fontSize:11,color:"var(--text2)"}}>hoặc click để chọn</div>
                <div style={{display:"flex",justifyContent:"center",gap:7,marginTop:12}}>
                  {[["📊 .xlsx","var(--green)"],["📄 .csv","var(--accent)"],["{} .json","#8B77FF"]].map(([l,c])=><span key={l} className="fmt-tag" style={{color:c,borderColor:c+"50",background:c+"12"}}>{l}</span>)}
                </div>
              </>}
            </div>
            {parseError&&<div className="alert alert-error" style={{marginTop:10}}>❌ {parseError}</div>}
            {/* Paste */}
            <div style={{marginTop:10}}>
              <button className="btn btn-ghost btn-sm" onClick={()=>setShowPaste(s=>!s)}>{showPaste?"▲ Ẩn":"▼ Dán dữ liệu trực tiếp (CSV / JSON)"}</button>
              {showPaste&&(
                <div style={{marginTop:10}}>
                  <div style={{display:"flex",gap:5,marginBottom:7}}>
                    {[["csv","CSV"],["json","JSON"]].map(([v,l])=><button key={v} className={`fchip-outline fchip ${pasteFmt===v?"active":""}`} onClick={()=>setPasteFmt(v)}>{l}</button>)}
                  </div>
                  <textarea value={pasteText} onChange={e=>setPasteText(e.target.value)} placeholder={pasteFmt==="csv"?"category,name,...\nserver,My Server,...":"[{\"category\":\"server\",...}]"} style={{width:"100%",height:120,background:"var(--s2)",border:"1px solid var(--b2)",borderRadius:"var(--r)",color:"var(--text)",fontFamily:"var(--mono)",fontSize:11,padding:"9px 11px",outline:"none",resize:"vertical"}} />
                  <button className="btn btn-primary btn-sm" style={{marginTop:6}} disabled={!pasteText.trim()} onClick={()=>handleResult(pasteFmt==="csv"?parseCSVImport(pasteText):parseJSONImport(pasteText))}>🔍 Phân tích</button>
                </div>
              )}
            </div>
            {/* Format guide */}
            <div style={{marginTop:14,padding:"11px 13px",background:"var(--s2)",borderRadius:"var(--r)",border:"1px solid var(--b1)"}}>
              <div style={{fontSize:10,fontWeight:700,color:"var(--text2)",marginBottom:7}}>📐 Cột bắt buộc (header row)</div>
              <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                {["category *","name *","description","tags (cách nhau ;)","expiry_date","linked_asset_serial","linked_employee_email","field1_label","field1_value","field1_secret (TRUE/FALSE)","field2_label","field2_value","field2_secret","... đến field6"].map(c=>(
                  <span key={c} style={{fontSize:9.5,padding:"2px 6px",background:c.includes("*")?"rgba(79,142,247,.1)":"var(--s4)",color:c.includes("*")?"var(--accent)":"var(--text3)",border:`1px solid ${c.includes("*")?"rgba(79,142,247,.2)":"var(--b2)"}`,borderRadius:4}}>{c}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        {step===2&&(
          <div>
            {fileName&&<div className="alert alert-info">📁 <strong>{fileName}</strong> — {rows.length} dòng</div>}
            {rows.filter(r=>!r._valid).length>0&&<div className="alert alert-warn">⚠️ {rows.filter(r=>!r._valid).length} dòng lỗi sẽ bị bỏ qua</div>}
            {/* Summary */}
            <div className="summary-bar">
              {[[rows.length,"Tổng","var(--text)"],[rows.filter(r=>r._valid).length,"Hợp lệ","var(--green)"],[rows.filter(r=>!r._valid).length,"Lỗi","var(--red)"],[validSel,"Sẽ import","var(--accent)"]].map(([n,l,c])=>(
                <div key={l} style={{display:"flex",alignItems:"center",gap:6}}>
                  <span className="sum-num" style={{color:c}}>{n}</span>
                  <span style={{fontSize:11,color:"var(--text2)"}}>{l}</span>
                </div>
              ))}
              <div style={{marginLeft:"auto",display:"flex",gap:6}}>
                <button className="btn btn-xs btn-secondary" onClick={()=>setSelected(new Set(rows.filter(r=>r._valid).map(r=>r.id)))}>Chọn tất cả</button>
                <button className="btn btn-xs btn-ghost" onClick={()=>setSelected(new Set())}>Bỏ chọn</button>
              </div>
            </div>
            {/* Filter tabs */}
            {(() => {
              const [rf,setRf] = useState("all");
              const shown = rows.filter(r=>rf==="all"?true:rf==="valid"?r._valid:!r._valid);
              return <>
                <div style={{display:"flex",gap:4,marginBottom:10}}>
                  {[["all","Tất cả"],["valid","✅ Hợp lệ"],["error","❌ Lỗi"]].map(([v,l])=><button key={v} className={`fchip-outline fchip ${rf===v?"active":""}`} onClick={()=>setRf(v)}>{l}</button>)}
                </div>
                <div className="prev-wrap">
                  <table>
                    <thead><tr><th style={{width:28}}><div className={`row-chk ${shown.filter(r=>r._valid).every(r=>selected.has(r.id))?"chk":""}`} onClick={()=>{const allSel=shown.filter(r=>r._valid).every(r=>selected.has(r.id));setSelected(prev=>{const n=new Set(prev);shown.filter(r=>r._valid).forEach(r=>allSel?n.delete(r.id):n.add(r.id));return n;})}} /></th><th>#</th><th>Status</th><th>Loại</th><th>Tên</th><th>Fields</th><th>Sức mạnh</th><th>Tags</th></tr></thead>
                    <tbody>{shown.map((row,i)=>{
                      const cat=getCat(row.category); const isChk=selected.has(row.id);
                      return <tr key={row.id}>
                        <td><div className={`row-chk ${isChk?"chk":""}`} onClick={()=>{if(!row._valid)return;setSelected(prev=>{const n=new Set(prev);isChk?n.delete(row.id):n.add(row.id);return n;})}}>{isChk&&<span style={{color:"#fff",fontSize:9}}>✓</span>}</div></td>
                        <td style={{fontSize:10,color:"var(--text3)",fontFamily:"var(--mono)"}}>{i+1}</td>
                        <td>{row._valid?<span style={{color:"var(--green)",fontSize:13}}>✓</span>:<div><span style={{color:"var(--red)",fontSize:13}}>✕</span>{row._errors.map((e,ei)=><div key={ei} style={{fontSize:9,color:"var(--red)",background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.2)",borderRadius:4,padding:"1px 5px",display:"inline-block",marginTop:2}}>{e}</div>)}</div>}</td>
                        <td>{row.category&&<span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"2px 7px",borderRadius:5,background:`${cat.color}18`,color:cat.color,fontSize:10,fontWeight:600}}>{cat.icon} {cat.label}</span>}</td>
                        <td style={{fontWeight:600,fontSize:11,maxWidth:150,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{row.name||<span style={{color:"var(--red)",fontStyle:"italic"}}>Trống</span>}</td>
                        <td><div style={{display:"flex",flexWrap:"wrap",gap:3}}>{row.fields.map(f=><span key={f.id} style={{fontSize:9,padding:"1px 5px",background:f.secret?"rgba(245,158,11,.1)":"var(--s4)",color:f.secret?"var(--yellow)":"var(--text3)",border:`1px solid ${f.secret?"rgba(245,158,11,.2)":"var(--b2)"}`,borderRadius:3}}>{f.secret?"🔒":""}{f.label}</span>)}</div></td>
                        <td>{row.strength>0&&<div style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:38,height:3,background:"var(--b2)",borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",width:`${row.strength}%`,background:sColor(row.strength)}} /></div><span style={{fontSize:9,color:sColor(row.strength),fontFamily:"var(--mono)"}}>{row.strength}%</span></div>}</td>
                        <td><div style={{display:"flex",gap:3,flexWrap:"wrap"}}>{(row.tags||[]).map(t=><span key={t} style={{fontSize:9,padding:"1px 4px",background:"var(--s4)",borderRadius:3,color:"var(--text3)"}}>{t}</span>)}</div></td>
                      </tr>;
                    })}</tbody>
                  </table>
                </div>
              </>;
            })()}
            <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:14}}>
              <button className="btn btn-ghost" onClick={reset}>← Chọn file khác</button>
              <button className="btn btn-success" disabled={validSel===0} onClick={doImport}>✅ Import {validSel} credentials</button>
            </div>
          </div>
        )}

        {step===3&&result&&(
          <div style={{textAlign:"center",padding:"32px 0"}}>
            <div style={{fontSize:52,marginBottom:14}}>🎉</div>
            <div style={{fontFamily:"var(--display)",fontSize:20,fontWeight:800,marginBottom:8}}>Import thành công!</div>
            <div style={{fontSize:12,color:"var(--text2)",marginBottom:18}}>Đã thêm <strong>{result.count}</strong> credentials vào Credential Vault</div>
            <div style={{display:"flex",justifyContent:"center",gap:8,flexWrap:"wrap",marginBottom:24}}>
              {Object.entries(result.byCat).map(([cat,cnt])=>{const c=getCat(cat);return <span key={cat} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"6px 14px",borderRadius:8,background:`${c.color}18`,color:c.color,fontWeight:700,fontSize:12}}>{c.icon} {c.label} ×{cnt}</span>;})}
            </div>
            <div style={{display:"flex",justifyContent:"center",gap:10}}>
              <button className="btn btn-secondary" onClick={reset}>📥 Import file khác</button>
              <button className="btn btn-primary">🔐 Xem Credential Vault</button>
            </div>
          </div>
        )}
      </div>
      {toast&&<Toast msg={toast} onDone={()=>setToast(null)} />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ROOT APP
// ═══════════════════════════════════════════════════════════════════════════
export default function App() {
  const [page, setPage] = useState("dashboard");
  const [employees]    = useState(INIT_EMPLOYEES);
  const [assets, setAssets]     = useState(INIT_ASSETS);
  const [purchase, setPurchase] = useState(INIT_PURCHASE);
  const [creds, setCreds]       = useState(INIT_CREDS);
  const [showAssign, setShowAssign] = useState(false);

  const PAGES = {
    dashboard: { label:"Dashboard",      icon:"⬛", title:"Dashboard",          sub:"Tổng quan hệ thống quản lý tài sản IT" },
    assets:    { label:"Tài sản",        icon:"💻", title:"Quản lý Tài sản",    sub:"Danh sách toàn bộ thiết bị CNTT" },
    purchase:  { label:"Mua sắm",        icon:"🛒", title:"Yêu cầu Mua sắm",   sub:"IT tạo và quản lý yêu cầu mua thiết bị", badge:purchase.filter(p=>p.status==="pending").length },
    assign:    { label:"Cấp phát",       icon:"📋", title:"Cấp phát Tài sản",  sub:"Bàn giao thiết bị cho nhân sự" },
    employees: { label:"Nhân sự",        icon:"👥", title:"Nhân sự & Tài sản", sub:"Xem tài sản theo từng nhân viên" },
    vault:     { label:"Credential Vault",icon:"🔐",title:"Credential Vault",   sub:"Kho mật khẩu & thông tin đăng nhập bảo mật" },
    import:    { label:"Import",         icon:"📥", title:"Import Credentials", sub:"Nhập dữ liệu từ Excel · CSV · JSON" },
  };

  const cur = PAGES[page];
  const vaultExpiring = creds.filter(c=>c.expiry&&(isExpiringSoon(c.expiry)||isExpired(c.expiry))).length;
  const weakCreds     = creds.filter(c=>c.strength<65).length;

  const NAV_SECTIONS = [
    { label:"Tổng quan",  items:["dashboard"] },
    { label:"Tài sản",    items:["assets","purchase","assign","employees"] },
    { label:"Bảo mật",    items:["vault","import"] },
  ];

  const BADGES = { purchase:purchase.filter(p=>p.status==="pending").length, vault:vaultExpiring+weakCreds };

  return (
    <>
      <style>{CSS}</style>
      <div className="app">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="sb-logo">
            <div className="sb-logo-icon">⚙️</div>
            <div><div className="sb-logo-name">IT Asset Hub</div><div className="sb-logo-sub">Enterprise · v3.0</div></div>
          </div>
          <nav className="sb-nav">
            {NAV_SECTIONS.map(sec=>(
              <div key={sec.label}>
                <div className="sb-sec">{sec.label}</div>
                {sec.items.map(k=>(
                  <button key={k} className={`sb-item ${page===k?"active":""}`} onClick={()=>setPage(k)}>
                    <span className="ic">{PAGES[k].icon}</span>{PAGES[k].label}
                    {BADGES[k]>0 && <span className="sb-badge">{BADGES[k]}</span>}
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="sb-foot">
            <div className="sb-user">
              <div className="sb-av">IT</div>
              <div><div style={{fontSize:11.5,fontWeight:600}}>IT Administrator</div><div style={{fontSize:9.5,color:"var(--text3)"}}>Full Access</div></div>
            </div>
          </div>
        </div>

        {/* Main */}
        <div className="main">
          <div className="topbar">
            <div><div className="tb-title">{cur.title}</div><div className="tb-sub">{cur.sub}</div></div>
            <div className="tb-right">
              {page!=="assign"&&page!=="vault"&&page!=="import"&&(
                <button className="btn btn-primary" onClick={()=>setShowAssign(true)}>+ Cấp phát</button>
              )}
            </div>
          </div>
          <div className="content" style={page==="vault"?{padding:0,display:"flex",flexDirection:"column",overflow:"hidden"}:{}}>
            {page==="dashboard" && <DashboardPage employees={employees} assets={assets} purchase={purchase} creds={creds} onNav={setPage} />}
            {page==="assets"    && <AssetsPage employees={employees} assets={assets} setAssets={setAssets} />}
            {page==="purchase"  && <PurchasePage purchase={purchase} setPurchase={setPurchase} />}
            {page==="assign"    && <AssignPage employees={employees} assets={assets} setAssets={setAssets} showAssignModal={showAssign} setShowAssignModal={setShowAssign} />}
            {page==="employees" && <EmployeePage employees={employees} assets={assets} />}
            {page==="vault"     && <VaultPage creds={creds} setCreds={setCreds} employees={employees} assets={assets} />}
            {page==="import"    && <ImportPage setCreds={setCreds} />}
          </div>
        </div>
      </div>
      {showAssign && page!=="assign" && (
        <AssignModal employees={employees} assets={assets} onClose={()=>setShowAssign(false)}
          onSuccess={(empId,ids)=>setAssets(prev=>prev.map(a=>ids.includes(a.id)?{...a,status:"assigned",assigned_to:empId}:a))} />
      )}
    </>
  );
}
