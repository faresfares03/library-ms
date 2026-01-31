async function requireSession() {
  const me = await API.req("/api/auth/me");
  if (!me.user) location.href = "login.html";
  return me.user;
}

async function logout() {
  await API.req("/api/auth/logout", "POST");
  location.href = "login.html";
}
