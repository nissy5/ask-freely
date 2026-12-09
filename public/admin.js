const loginPanel=document.querySelector("#login-panel"), questionsPanel=document.querySelector("#questions-panel");
const loginForm=document.querySelector("#login-form"), loginMessage=document.querySelector("#login-message");
const questionsBox=document.querySelector("#questions");
async function loadQuestions(){
  questionsBox.innerHTML='<p class="empty">Loading questions...</p>';
  try{
    const r=await fetch("/api/admin/questions");const data=await r.json();
    if(!r.ok)throw new Error(data.error||"Please sign in again.");
    questionsBox.replaceChildren();
    if(!data.questions.length){questionsBox.innerHTML='<p class="empty">No questions yet.</p>';return;}
    data.questions.forEach((item, index) => {
      const card=document.createElement("article");card.className="question";
      const p=document.createElement("p");p.textContent=`${index + 1}. ${item.question}`;
      const del=document.createElement("button");del.className="delete";del.textContent="Delete";
      del.addEventListener("click",async()=>{
        if(!confirm("Delete this question?"))return;
        const response=await fetch(`/api/admin/questions/${item.id}`,{method:"DELETE"});
        if(response.ok)loadQuestions();else alert("Could not delete this question.");
      });
      card.append(p,del);questionsBox.append(card);
    });
  }catch(err){questionsBox.innerHTML=`<p class="empty">${err.message}</p>`;loginPanel.hidden=false;questionsPanel.hidden=true;}
}
loginForm.addEventListener("submit",async e=>{
  e.preventDefault();loginMessage.textContent="";
  try{
    const r=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:document.querySelector("#password").value})});
    const data=await r.json();if(!r.ok)throw new Error(data.error||"Sign-in failed.");
    loginPanel.hidden=true;questionsPanel.hidden=false;await loadQuestions();
  }catch(err){loginMessage.textContent=err.message;}
});
document.querySelector("#refresh").addEventListener("click",loadQuestions);
document.querySelector("#logout").addEventListener("click",async()=>{
  await fetch("/api/admin/logout",{method:"POST"});questionsPanel.hidden=true;loginPanel.hidden=false;document.querySelector("#password").value="";
});
