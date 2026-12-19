export type Role = 'guest' | 'owner';
export type Session = {ownerAuthenticated: boolean; ownerConfigured: boolean};

async function request<T>(path: string, data?: unknown): Promise<T> {
  const response=await fetch('/api/'+path, {
    credentials:'same-origin',
    ...(data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  });
  const json=await response.json().catch(()=>({}));
  if(!response.ok || json.error) throw new Error(json.error || 'Не удалось соединиться с сервером');
  return json.data as T;
}
export const getSession=()=>request<Session>('session');
export const loginOwner=(username:string,password:string)=>request<Session>('login',{username,password});
export const logoutOwner=()=>request<Session>('logout',{});
export const apiAction=(role:Role,action:string,args:any={})=>request<any>('actions',{role,action,args});
