// NEW FILE (or add into your existing api util): frontend\src\utils\sqlApi.js
//
// Drop-in replacement for whatever raw fetch() call you currently make to
// /ntalk/api/v1/sql/generate. Never lets a non-2xx response or network
// failure become an unhandled throw inside a render path — return an
// object with { success, error } that the calling component can render
// as an inline banner instead of crashing.

export async function callSqlGenerate(payload) {
  try {
    const res = await fetch("/ntalk/api/v1/sql/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      // backend already sends { success:false, error, error_code }
      return { success: false, error: data?.error || `Request failed (${res.status})` };
    }
    return data;
  } catch (err) {
    return { success: false, error: "Network error — check connection." };
  }
}

// Usage in the component that fires the SQL-mode chat request:
//
//   const response = await callSqlGenerate(payload);
//   if (!response.success) {
//     setChatError(response.error);   // render banner, don't crash
//     return;
//   }
//   // ...use response as before