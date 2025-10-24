export function requireGroup(groupName){
  return (req,res,next)=>{
    const groups = req.user?.['cognito:groups'] || [];
    const ok = Array.isArray(groups) ? groups.includes(groupName) : String(groups||'') === groupName;
    if (!ok) return res.status(403).json({ error: 'Forbidden: requires group ' + groupName });
    next();
  };
}
