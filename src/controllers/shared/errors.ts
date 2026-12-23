export function errorText(error:unknown){
  if(error&&typeof error==='object'&&'status' in error&&error.status===409)return 'This record changed in another tab or device. Reopen it before editing; your draft is still here.';
  return error instanceof Error?error.message:'Operation failed. Your saved library remains on this device.';
}
