// Extra features. Needs more.sql.
const seen = (id, v) => { try { if (v) localStorage.setItem("seen" + me + id, v); return +localStorage.getItem("seen" + me + id); } catch { return 0; } };

async function remove(table, id, node) {
  if (!confirm("Delete this for everyone?")) return;
  const { data, error } = await db.from(table).delete().eq("id", id).select();
  if (error || !data.length) return note(error ? error.message : "Not deleted. Run more.sql in Supabase.");
  node.remove();
}

async function endFriend(id, block) {
  if (!confirm(block ? "Block this person?" : "Remove this friend or request?")) return;
  if (block) { const { error } = await db.from("blocks").insert({ blocked: id }); if (error && error.code !== "23505") return note(error.message); }
  const { error } = await db.from("friendships").delete().or(`and(requester.eq.${me},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${me})`);
  if (error) return note(error.message);
  chatsScreen();
}

async function profileBox() {
  const { data: p } = await db.from("profiles").select("*").eq("id", me).single();
  const { data: blocked } = await db.from("blocks").select("blocked");
  if (screen !== "me" || !p) return;
  const box = el("form", "stack"), pic = el("img", "avatar"), pick = el("input", ""), bio = el("input", "");
  pic.src = p.avatar || "icon.png"; pic.alt = "Your photo"; pick.type = "file"; pick.accept = "image/*";
  bio.value = p.bio || ""; bio.maxLength = 160; bio.placeholder = "About you";
  let avatar = p.avatar;
  pick.onchange = async () => {
    const img = new Image(); img.src = URL.createObjectURL(pick.files[0]); await img.decode();
    const c = document.createElement("canvas"), s = Math.min(img.width, img.height); c.width = c.height = 128;
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 128, 128);
    pic.src = avatar = c.toDataURL("image/jpeg", 0.8);
  };
  box.append(pic, pick, bio, el("button", "", "Save profile"));
  box.onsubmit = async (e) => { e.preventDefault(); const { error } = await db.from("profiles").update({ bio: bio.value.trim(), avatar }).eq("id", me); note(error ? error.message : "Profile saved."); };
  $("list").append(box);
  for (const b of blocked || []) {
    const { data: who } = await db.from("profiles").select("username").eq("id", b.blocked).single();
    const u = el("button", "plain", "Unblock " + (who ? who.username : ""));
    u.onclick = async () => { await db.from("blocks").delete().match({ blocker: me, blocked: b.blocked }); u.remove(); };
    $("list").append(u);
  }
}

async function membersBox(g) {
  const [m, f] = await Promise.all([
    db.from("group_members").select("user_id").eq("group_id", g.id),
    db.from("friendships").select("*").eq("accepted", true)
  ]);
  const ids = (m.data || []).map((x) => x.user_id);
  const all = (await db.from("profiles").select("id, username").in("id", ids.concat((f.data || []).map((x) => x.requester === me ? x.addressee : x.requester)))).data || [];
  if (screen !== "group" || room !== g.id) return;
  const box = el("details", "members"); box.append(el("summary", "", "Members: " + all.filter((p) => ids.includes(p.id)).map((p) => p.username).join(", ")));
  for (const p of all.filter((p) => !ids.includes(p.id) && p.id !== me)) {
    const b = el("button", "plain", "Add " + p.username);
    b.onclick = async () => { const { error } = await db.rpc("add_member", { gid: g.id, friend: p.id }); if (error) note(error.message); else groupScreen(g); };
    box.append(b);
  }
  app.querySelector("header").after(box);
}

// Phone back button returns to the previous screen.
const inner = ["chat", "group", "game", "newgroup"];
function track(name) {
  const deep = history.state && history.state.deep;
  if (inner.includes(name)) { if (!deep) history.pushState({ deep: 1 }, ""); } else if (deep) history.back();
}
addEventListener("popstate", () => { if (inner.includes(screen) && !(history.state && history.state.deep)) $("back").click(); });

// Stickers travel as ordinary text, so no database change is needed.
const stickerCode = /^(?:([a-z0-9_]+): )?\[sticker:([\w-]+)\]$/;
function showSticker(bubble, body) {
  const m = body.match(stickerCode);
  if (!m || !STICKERS.includes(m[2])) return;
  const img = el("img", "sticker"); img.src = "stickers/" + m[2] + ".webp"; img.alt = "Sticker";
  img.onload = () => { const l = $("list"); if (l) l.scrollTop = l.scrollHeight; };
  bubble.textContent = m[1] ? m[1] + ":" : ""; bubble.classList.add("has-sticker"); bubble.append(img);
}
function stickerPicker() {
  const form = $("f"), send = form.querySelector("button"), open = el("button", "plain", "🙂");
  const tray = el("div", "tray"); tray.hidden = true;
  open.type = "button"; open.setAttribute("aria-label", "Stickers");
  open.onclick = () => {
    tray.hidden = !tray.hidden;
    if (tray.children.length) return;
    for (const name of STICKERS) {
      const b = el("button", ""), img = el("img", "");
      b.type = "button"; b.setAttribute("aria-label", name.replace(/_/g, " "));
      img.loading = "lazy"; img.src = "stickers/" + name + ".webp"; img.alt = ""; b.append(img);
      b.onclick = () => { const draft = $("t").value; $("t").value = "[sticker:" + name + "]"; send.click(); $("t").value = draft; tray.hidden = true; };
      tray.append(b);
    }
  };
  form.prepend(open); form.before(tray);
}
