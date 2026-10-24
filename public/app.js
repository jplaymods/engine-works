const message=document.querySelector('#message');
async function api(path,method='GET',body) {
  const response=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  const result=await response.json();if(!response.ok)throw Error(result.error||'Request failed');return result;
}
async function load() {
  const list=document.querySelector('#ideas');list.replaceChildren();
  for(const idea of await api('/ideas')) {
    const item=document.createElement('li');const text=document.createElement('span');text.textContent=idea.text;
    const remove=document.createElement('button');remove.textContent='Delete';remove.className='secondary';remove.onclick=()=>action(()=>api('/ideas/'+idea.id,'DELETE'));
    item.append(text,remove);list.append(item);
  }
  if(!list.children.length){const empty=document.createElement('li');empty.textContent='Your next project starts with an idea.';list.append(empty);}
}
async function action(fn) {message.textContent='';try{await fn();await load();}catch(error){message.textContent=error.message;}}
document.querySelector('#idea-form').onsubmit=event=>{event.preventDefault();const input=event.currentTarget.elements.idea;action(async()=>{await api('/ideas','POST',{text:input.value});input.value='';});};
action(()=>Promise.resolve());
