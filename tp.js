/* Palmarès · connexion avec le compte Toujours Positif (le même compte que Mon dégoût de MMI) */
(function () {
  "use strict";
  var SUPABASE_URL = "https://jkqkohhfoqaeszfzykbo.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_wZPckTyWZG-D9gs6HorRKA_snXc1h_O";
  var CONSENT_VERSION = "2026-11-26";
  var LEGAL = "https://toujourspositif.github.io/mondegoutdemmi/";
  var sb = null;
  try { sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); } catch (e) { sb = null; }

  var listeners = [];
  var TP = {
    sb: sb, user: null, ready: false,
    RARE_IDS: ["ny", "mono", "cliff", "nuit", "rire", "duel", "rev", "cri", "gent"],
    onUser: function (fn) { listeners.push(fn); if (TP.ready) fn(TP.user); }
  };
  window.TP = TP;

  function el(tag, attrs) {
    var n = document.createElement(tag);
    for (var k in (attrs || {})) { if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) n.appendChild(arguments[i]);
    return n;
  }
  TP.toast = function (msg) {
    var t = el("div", { class: "tptoast", role: "status", text: msg });
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4200);
  };
  TP.sha256 = async function (str) {
    if (!window.crypto || !crypto.subtle) throw new Error("no_crypto");
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  };

  /* ---------- styles et fenêtre de connexion ---------- */
  var css = el("style", { text:
    ".tpdlg{border:0;border-radius:22px;padding:24px;max-width:420px;width:calc(100% - 28px);background:var(--sf,#fff);color:var(--ink,#1B1A55);font:500 16px/1.5 'Bricolage Grotesque',system-ui,sans-serif}" +
    ".tpdlg::backdrop{background:rgba(10,10,40,.8)}" +
    ".tpdlg h2{margin:0 0 10px;font-weight:800;font-size:24px;letter-spacing:-.02em}" +
    ".tpdlg label{display:block;font-weight:800;font-size:15px;margin:12px 0 4px}" +
    ".tpdlg input[type=text],.tpdlg input[type=email],.tpdlg input[type=password]{font:inherit;width:100%;padding:11px 13px;border-radius:12px;border:2px solid var(--pri,#3326E8);background:var(--bg,#ECEBFF);color:var(--ink,#1B1A55)}" +
    ".tpdlg .tpchk{display:flex;gap:8px;align-items:flex-start;font-weight:500;font-size:14px;color:var(--mut,#5B5A8F)}" +
    ".tpdlg .tpchk input{margin-top:4px}.tpdlg a{color:inherit}" +
    ".tprow{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}" +
    ".tpnote{color:var(--mut,#5B5A8F);font-size:14px;margin:8px 0 0}" +
    ".tperr{color:#d6204f;font-weight:800;min-height:1.4em;margin:10px 0 0}" +
    ".tplink{background:none;border:0;padding:0;margin-top:8px;color:var(--pri,#3326E8);text-decoration:underline;font-weight:800;border-radius:0;cursor:pointer;font:inherit;font-weight:800}" +
    ".tptoast{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:#1B1A55;color:#fff;padding:11px 18px;border-radius:99px;font-weight:800;z-index:99;max-width:90vw;text-align:center}" });
  document.head.appendChild(css);

  var dlg = null, signup = false;
  function build() {
    if (dlg) return;
    dlg = el("dialog", { class: "tpdlg", id: "tpdlg" });
    dlg.innerHTML =
      '<form id="tpform" novalidate><h2 id="tptitle">Connexion</h2><p class="tpnote" id="tpnote"></p>' +
      '<div id="tpfp" hidden><label for="tppseudo">Pseudo (2 à 20 caractères)</label><input id="tppseudo" type="text" maxlength="20" autocomplete="nickname"></div>' +
      '<label for="tpemail">Email</label><input id="tpemail" type="email" autocomplete="email">' +
      '<label for="tppass">Mot de passe (6 caractères minimum)</label><input id="tppass" type="password" autocomplete="current-password">' +
      '<label class="tpchk" id="tpfc" hidden><input type="checkbox" id="tpconsent"><span>J’ai 15 ans ou plus et j’accepte la <a href="' + LEGAL + 'confidentialite.html" target="_blank" rel="noopener">politique de confidentialité</a> et les <a href="' + LEGAL + 'cgu.html" target="_blank" rel="noopener">CGU</a>.</span></label>' +
      '<div class="tprow"><button type="submit" id="tpsubmit">Se connecter</button><button type="button" class="alt" id="tpcancel">Annuler</button></div>' +
      '<p class="tperr" id="tperr" role="alert"></p><button type="button" class="tplink" id="tpswap"></button>' +
      '<p class="tpnote">Un seul compte pour tous les sites Toujours Positif, dont Mon dégoût de MMI.</p></form>';
    document.body.appendChild(dlg);
    var $ = function (id) { return document.getElementById(id); };
    $("tpcancel").addEventListener("click", function () { dlg.close(); });
    $("tpswap").addEventListener("click", function () { mode(!signup); });
    var down = false;
    function outside(ev) { var r = dlg.getBoundingClientRect(); return ev.target === dlg && (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom); }
    dlg.addEventListener("mousedown", function (ev) { down = outside(ev); });
    dlg.addEventListener("click", function (ev) { if (down && outside(ev)) dlg.close(); down = false; });
    $("tpform").addEventListener("submit", submit);
  }
  function mode(s) {
    signup = s;
    var $ = function (id) { return document.getElementById(id); };
    $("tptitle").textContent = s ? "Crée ton compte" : "Connexion";
    $("tpsubmit").textContent = s ? "Créer mon compte" : "Se connecter";
    $("tpswap").textContent = s ? "Déjà un compte ? Connecte-toi" : "Pas encore de compte ? Crée-le";
    $("tpfp").hidden = !s; $("tpfc").hidden = !s;
    $("tppass").autocomplete = s ? "new-password" : "current-password";
    $("tperr").textContent = "";
  }
  function frErr(m) {
    m = (m || "").toLowerCase();
    if (m.indexOf("invalid login") > -1) return "Email ou mot de passe incorrect.";
    if (m.indexOf("not confirmed") > -1) return "Confirme d’abord ton email avec le lien reçu.";
    if (m.indexOf("already") > -1) return "Cette adresse est déjà utilisée : connecte-toi avec.";
    if (m.indexOf("rate limit") > -1 || m.indexOf("too many") > -1) return "Trop de tentatives. Patiente un peu.";
    return "Ça n’a pas marché. Réessaie dans un instant.";
  }
  async function submit(ev) {
    ev.preventDefault();
    var $ = function (id) { return document.getElementById(id); };
    var err = $("tperr"); err.textContent = "";
    if (!sb) { err.textContent = "Connexion indisponible pour le moment."; return; }
    var email = $("tpemail").value.trim(), pass = $("tppass").value, pseudo = $("tppseudo").value.trim();
    if (!email || pass.length < 6) { err.textContent = "Email et mot de passe (6 caractères minimum) requis."; return; }
    var btn = $("tpsubmit"); btn.disabled = true;
    try {
      if (signup) {
        if (pseudo.length < 2 || pseudo.length > 20) { err.textContent = "Choisis un pseudo de 2 à 20 caractères."; return; }
        var av = await sb.rpc("pseudo_available", { p_pseudo: pseudo });
        if (!av.error && av.data === false) { err.textContent = "Ce pseudo est déjà pris."; return; }
        if (!$("tpconsent").checked) { err.textContent = "Coche la case pour confirmer ton âge et accepter les CGU."; return; }
        var r = await sb.auth.signUp({ email: email, password: pass, options: {
          emailRedirectTo: location.origin + location.pathname,
          data: { pseudo: pseudo, consent_at: new Date().toISOString(), consent_version: CONSENT_VERSION, age_min_confirmed: true } } });
        if (r.error) { err.textContent = frErr(r.error.message); return; }
        dlg.close();
        if (!r.data.session) TP.toast("Compte créé ! Clique sur le lien reçu par email, puis connecte-toi.");
      } else {
        var r2 = await sb.auth.signInWithPassword({ email: email, password: pass });
        if (r2.error) { err.textContent = frErr(r2.error.message); return; }
        dlg.close();
      }
      $("tppass").value = "";
    } finally { btn.disabled = false; }
  }
  TP.openLogin = function (isSignup, note) {
    build(); mode(!!isSignup);
    document.getElementById("tpnote").textContent = note || "";
    dlg.showModal();
  };
  TP.logout = async function () { if (sb) await sb.auth.signOut(); };

  /* ---------- session : profil créé si besoin (même logique que Mon dégoût), tampon Palmarès ---------- */
  async function ensureProfile(user) {
    var r = await sb.from("profiles").select("pseudo").eq("id", user.id).maybeSingle();
    if (r.data) return r.data.pseudo;
    var meta = (user.user_metadata && user.user_metadata.pseudo) || (user.email || "pote").split("@")[0];
    var name = String(meta).slice(0, 20), tries = 0, ins;
    do {
      ins = await sb.from("profiles").insert({ id: user.id, pseudo: name }).select("pseudo").single();
      if (ins.error && ins.error.code === "23505") { name = String(meta).slice(0, 15) + Math.floor(Math.random() * 900 + 100); tries++; }
      else break;
    } while (tries < 5);
    return (ins.data && ins.data.pseudo) || name;
  }
  async function setUser(session) {
    var u = session ? session.user : null, changed = (u && u.id) !== (TP.user && TP.user.id);
    TP.user = u; TP.pseudo = null;
    if (u && changed) {
      try { TP.pseudo = await ensureProfile(u); await sb.rpc("register_game", { p_slug: "palmares" }); } catch (e) { /* hors ligne ou base non à jour : on continue */ }
    }
    TP.ready = true;
    listeners.forEach(function (fn) { try { fn(TP.user); } catch (e) { console.error(e); } });
  }
  if (sb) {
    sb.auth.onAuthStateChange(function (ev, session) {
      if (ev === "INITIAL_SESSION" || ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "USER_UPDATED") setTimeout(function () { setUser(session); }, 0);
    });
  } else { TP.ready = true; }
})();
