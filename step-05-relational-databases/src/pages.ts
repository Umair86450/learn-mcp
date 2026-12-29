// The two pages a person sees while connecting: sign in, and consent.
// They are plain HTML with a small script. Values from the address bar are shown
// with textContent, never as HTML, so a crafted link cannot inject markup.

const style = `
body{font:16px system-ui,sans-serif;max-width:26rem;margin:4rem auto;padding:0 1rem;color:#1a1a1a}
h1{font-size:1.4rem} label{display:block;margin:.8rem 0 .2rem}
input{width:100%;padding:.5rem;box-sizing:border-box}
button{margin-top:1rem;padding:.55rem 1rem;font-size:1rem;cursor:pointer}
.alt{background:none;border:none;color:#06c;padding:0;margin-top:1.2rem;text-decoration:underline}
#msg{color:#b00020;min-height:1.4rem;margin-top:.8rem} code{word-break:break-all}
.hint{font-size:.85rem;color:#555;margin:.3rem 0} .check{display:flex;gap:.4rem;align-items:center;margin-top:.6rem} .check input{width:auto}
button:disabled{opacity:.5;cursor:not-allowed} ul{padding-left:1.2rem}`;

function page(title: string, body: string, script: string, nonce: string): Response {
	const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style nonce="${nonce}">${style}</style></head><body>${body}<script nonce="${nonce}">${script}</script></body></html>`;
	return new Response(html, {
		headers: {
			"content-type": "text/html; charset=utf-8",
			// Only our own inline script and styles may run, and only same-site requests.
			"content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
			"x-frame-options": "DENY",
			"cache-control": "no-store",
		},
	});
}

const newNonce = () => btoa(crypto.randomUUID());

// After sign-in the server answers with the address to go to next (the consent
// page). oauth_query is the signed query string of this page: it ties the
// sign-in to the app that asked for it.
export function signInPage(): Response {
	const nonce = newNonce();
	const body = `<h1 id="title">Sign in to Stockroom</h1>
<form id="f"><div id="nameRow" hidden><label for="name">Your name</label><input id="name" autocomplete="name"></div>
<label for="email">Email</label><input id="email" type="email" required autocomplete="email" autofocus>
<label for="password">Password</label><input id="password" type="password" required autocomplete="current-password">
<p class="hint" id="hint" hidden>At least 10 characters.</p>
<label class="check"><input id="show" type="checkbox"> Show password</label>
<button id="go" type="submit">Sign in</button></form><div id="msg" role="alert"></div>
<button class="alt" id="toggle" type="button">New here? Create an account</button>`;
	const script = `
let signUp=false;const $=id=>document.getElementById(id);
$('show').onchange=()=>{$('password').type=$('show').checked?'text':'password'};
$('toggle').onclick=()=>{signUp=!signUp;$('nameRow').hidden=!signUp;$('name').required=signUp;$('hint').hidden=!signUp;
$('password').autocomplete=signUp?'new-password':'current-password';
// The length rule is for new passwords only. An older, shorter one must still sign in.
$('password').minLength=signUp?10:0;
$('title').textContent=signUp?'Create your Stockroom account':'Sign in to Stockroom';
$('go').textContent=signUp?'Create account':'Sign in';
$('toggle').textContent=signUp?'Have an account? Sign in':'New here? Create an account';$('msg').textContent=''};
$('f').onsubmit=async e=>{e.preventDefault();$('msg').textContent='';$('go').disabled=true;
try{const body={email:$('email').value,password:$('password').value,oauth_query:location.search.slice(1)};
if(signUp)body.name=$('name').value;
const res=await fetch(signUp?'/api/auth/sign-up/email':'/api/auth/sign-in/email',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
const data=await res.json().catch(()=>({}));
if(res.status===429){$('msg').textContent='Too many tries. Wait a minute and try again.';return}
if(!res.ok){$('msg').textContent=data.message||'Could not sign in. Check your email and password.';return}
if(data.url){location.href=data.url}else{$('msg').textContent='Signed in. You can close this page.'}
}finally{$('go').disabled=false}};`;
	return page("Sign in", body, script, nonce);
}

// Shown once the person is signed in. It says who is signed in and what the app
// asks for, in plain words, and lets them sign out to use another account.
export function consentPage(): Response {
	const nonce = newNonce();
	const body = `<h1>Allow access?</h1>
<p id="who">Checking who you are...</p>
<p>The app <code id="client"></code> wants to:</p>
<ul id="scopes"></ul>
<button id="yes" disabled>Allow</button> <button id="no">Deny</button>
<div id="msg" role="alert"></div>
<button class="alt" id="out" type="button">Not you? Sign out and use another account</button>`;
	const script = `
const $=id=>document.getElementById(id);const q=new URLSearchParams(location.search);
const WORDS={openid:'Know that it is you',profile:'See your name',email:'See your email address',offline_access:'Stay connected until you disconnect it'};
$('client').textContent=q.get('client_id')||'(unknown app)';
for(const s of (q.get('scope')||'').split(' ').filter(Boolean)){const li=document.createElement('li');li.textContent=WORDS[s]||s;$('scopes').appendChild(li)}
fetch('/api/auth/get-session').then(r=>r.json()).then(d=>{
if(d&&d.user){$('who').textContent='Signed in as '+d.user.email+'.';$('yes').disabled=false}
else{$('who').textContent='You are not signed in.';$('out').textContent='Go to sign in'}
}).catch(()=>{$('who').textContent='Could not check who you are.'});
async function answer(accept){$('msg').textContent='';
const res=await fetch('/api/auth/oauth2/consent',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({accept,oauth_query:location.search.slice(1)})});
const data=await res.json().catch(()=>({}));
if(!res.ok){$('msg').textContent=data.message||'Something went wrong.';return}
if(data.url)location.href=data.url}
$('yes').onclick=()=>answer(true);$('no').onclick=()=>answer(false);
$('out').onclick=async()=>{await fetch('/api/auth/sign-out',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});location.href='/sign-in'+location.search};`;
	return page("Allow access", body, script, nonce);
}

// The first stop after the app sends the person here. It says which account is
// signed in, so the person never connects as the wrong one by accident.
export function continuePage(): Response {
	const nonce = newNonce();
	const body = `<h1>Connect to Stockroom</h1>
<p id="who">Checking who you are...</p>
<button id="go" disabled>Continue</button>
<div id="msg" role="alert"></div>
<button class="alt" id="out" type="button">Not you? Sign out and use another account</button>`;
	const script = `
const $=id=>document.getElementById(id);
fetch('/api/auth/get-session').then(r=>r.json()).then(d=>{
if(d&&d.user){$('who').textContent='Signed in as '+d.user.email+'.';$('go').disabled=false}
else{$('who').textContent='You are not signed in.';$('out').textContent='Go to sign in'}
}).catch(()=>{$('who').textContent='Could not check who you are.'});
$('go').onclick=async()=>{$('msg').textContent='';$('go').disabled=true;
const res=await fetch('/api/auth/oauth2/continue',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({postLogin:true,oauth_query:location.search.slice(1)})});
const data=await res.json().catch(()=>({}));
if(!res.ok){$('msg').textContent=data.message||'Something went wrong. Start again from the app.';$('go').disabled=false;return}
if(data.url)location.href=data.url};
$('out').onclick=async()=>{await fetch('/api/auth/sign-out',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});location.href='/sign-in'+location.search};`;
	return page("Connect", body, script, nonce);
}
