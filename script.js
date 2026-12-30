/* SX3C Innoventure 2.0 registration frontend.
   Configure SUPABASE_URL and SUPABASE_ANON_KEY below before deployment.
   Never put a Supabase service-role key in this file. */
const SUPABASE_URL = "https://lrrcjgqxfjvbbitsdbvw.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_YDRQBKeHu4jgQK2obM_ekA_hMd65_XO";
const supabaseReady = !SUPABASE_URL.startsWith("YOUR_") &&
  !SUPABASE_ANON_KEY.startsWith("YOUR_") &&
  window.supabase?.createClient;
const db = supabaseReady ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const memberCount = document.getElementById("memberCount");
const membersContainer = document.getElementById("membersContainer");
const consentContainer = document.getElementById("consentContainer");
const receiptInput = document.getElementById("receipt");
const form = document.getElementById("registrationForm");
const message = document.getElementById("formMessage");
const submitButton = document.getElementById("submitButton");

const levels = ["NEB Class 11", "NEB Class 12", "AS Level", "A2 Level"];
const sections = ["A","B","C","D","E","F","G","H","I"];

function memberMarkup(i) {
  const n = i + 1;
  return `<section class="member-card" data-member="${n}">
    <div class="member-head"><strong>Member ${n}</strong><span>PARTICIPANT ${String(n).padStart(2,"0")}</span></div>
    <div class="member-grid">
      <div class="field full"><label for="member${n}Name">Full name <span>*</span></label><input id="member${n}Name" name="member${n}Name" maxlength="120" required placeholder="Member ${n}'s full name"></div>
      <div class="field"><label for="member${n}Level">Academic level <span>*</span></label><select id="member${n}Level" name="member${n}Level" required>${levels.map(x=>`<option value="${x}">${x}</option>`).join("")}</select></div>
      <div class="field"><label for="member${n}Section">Section <span>*</span></label><select id="member${n}Section" name="member${n}Section" required>${sections.map(x=>`<option value="${x}">${x}</option>`).join("")}</select></div>
      <div class="field full"><label for="member${n}Email">College email address <span>*</span></label><input id="member${n}Email" name="member${n}Email" type="email" maxlength="254" required placeholder="Enter your college email"></div>
    </div>
  </section>`;
}
function consentMarkup(i) {
  const n = i + 1;
  return `<section class="consent-card">
    <h4>Member ${n} — Photography and recording</h4>
    <p>Do you consent to being photographed or recorded during SX3C Innoventure 2.0?</p>
    <div class="consent-options">
      <label class="choice"><input type="radio" name="member${n}Photo" value="yes" required> Yes</label>
      <label class="choice"><input type="radio" name="member${n}Photo" value="no" required> No</label>
    </div>
  </section>
  <section class="consent-card">
    <h4>Member ${n} — Publication</h4>
    <p>Do you consent to SX3C publishing your photographs and videos on its official social media platforms and event-related promotional materials?</p>
    <div class="consent-options">
      <label class="choice"><input type="radio" name="member${n}Publish" value="yes" required> Yes</label>
      <label class="choice"><input type="radio" name="member${n}Publish" value="no" required> No</label>
    </div>
  </section>`;
}
function renderMembers() {
  const count = Number(memberCount.value);
  membersContainer.innerHTML = Array.from({length:count},(_,i)=>memberMarkup(i)).join("");
  consentContainer.innerHTML = Array.from({length:count},(_,i)=>consentMarkup(i)).join("");
}
memberCount.addEventListener("change", renderMembers);
renderMembers();

receiptInput.addEventListener("change",()=>{
  const f = receiptInput.files?.[0];
  document.getElementById("fileName").textContent = f ? `${f.name} · ${(f.size/1024/1024).toFixed(2)} MB` : "No file selected";
});
function showMessage(text,kind="error"){message.textContent=text;message.className=`form-message ${kind}`;}
function getConsent(name){
  return form.querySelector(`input[name="${name}"]:checked`)?.value === "yes";
}
function getExtension(file){
  const byMime={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","image/heic":"heic","image/heif":"heif"};
  return byMime[file.type] || file.name.split(".").pop().toLowerCase();
}
function safeEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);}

form.addEventListener("submit",async(e)=>{
  e.preventDefault();
  message.textContent="";
  if(!db){showMessage("Setup is incomplete. The organizing team must add the Supabase project URL and public key in script.js.");return;}
  if(!form.reportValidity()){showMessage("Please complete every required field and both consent choices for every member.");return;}
  const count=Number(memberCount.value), receipt=receiptInput.files?.[0];
  if(!receipt){showMessage("Please upload your payment receipt.");return;}
  const allowed=["image/jpeg","image/png","image/webp","image/gif","image/heic","image/heif"];
  if(!allowed.includes(receipt.type)){showMessage("Please upload an image file (JPG, PNG, WEBP, GIF or HEIC).");return;}
  if(receipt.size>5*1024*1024){showMessage("Your receipt must be 5 MB or smaller.");return;}
  const members=[];
  for(let i=1;i<=count;i++){
    const name=form.elements[`member${i}Name`].value.trim();
    const email=form.elements[`member${i}Email`].value.trim();
    if(!safeEmail(email)){showMessage(`Please enter a valid college email for Member ${i}.`);return;}
    members.push({
      full_name:name,
      academic_level:form.elements[`member${i}Level`].value,
      section:form.elements[`member${i}Section`].value,
      college_email:email,
      photography_consent:getConsent(`member${i}Photo`),
      publication_consent:getConsent(`member${i}Publish`)
    });
  }
  const registrationId=crypto.randomUUID();
  const ext=getExtension(receipt);
  const receiptPath=`public-submissions/${registrationId}.${ext}`;
  submitButton.disabled=true;
  submitButton.querySelector("span").textContent="Submitting securely…";
  try{
    const {error:uploadError}=await db.storage.from("payment-receipts").upload(receiptPath,receipt,{contentType:receipt.type,upsert:false});
    if(uploadError) throw uploadError;
    const payload={
      id:registrationId,
      team_name:form.elements.teamName.value.trim(),
      member_count:count,
      theme:form.elements.theme.value,
      members,
      receipt_path:receiptPath,
      payment_status:"submitted"
    };
    const {error:insertError}=await db.from("registrations").insert(payload);
    if(insertError){
      await db.storage.from("payment-receipts").remove([receiptPath]);
      throw insertError;
    }
    form.reset();memberCount.value="1";renderMembers();document.getElementById("fileName").textContent="No file selected";
    showMessage(`Registration submitted successfully. Your registration ID is ${registrationId}. Please save this ID for your records.`, "success");
  }catch(err){
    console.error(err);
    showMessage(err.message?.includes("Failed to fetch")?"Could not connect to the registration server. Please check your internet connection and try again.":`Submission failed: ${err.message || "Please try again."}`);
  }finally{
    submitButton.disabled=false;
    submitButton.querySelector("span").textContent="Submit registration";
  }
});
