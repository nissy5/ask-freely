const form=document.querySelector("#question-form");
const field=document.querySelector("#question");
const count=document.querySelector("#count");
const message=document.querySelector("#message");
const submit=document.querySelector("#submit");
field.addEventListener("input",()=>count.textContent=field.value.length);
form.addEventListener("submit",async e=>{
  e.preventDefault(); message.textContent="";
  const question=field.value.trim();
  if(!question){message.textContent="Please type your question.";return;}
  submit.disabled=true;submit.textContent="Submitting...";
  try{
    const r=await fetch("/api/questions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question})});
    const data=await r.json();
    if(!r.ok)throw new Error(data.error||"Please try again.");
    form.reset();count.textContent="0";message.textContent="Your question has been submitted. Thank you for sharing! ♡";
  }catch(err){message.textContent=err.message;}
  finally{submit.disabled=false;submit.textContent="Submit question";}
});
