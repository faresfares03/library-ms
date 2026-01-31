const API = {
  async req(path, method="GET", body=null){
    const res = await fetch(path, {
      method,
      headers: body ? {"Content-Type":"application/json"} : undefined,
      credentials: "include",
      body: body ? JSON.stringify(body) : null
    });
    const data = await res.json().catch(()=> ({}));
    if(!res.ok) throw { status: res.status, data };
    return data;
  }
};
