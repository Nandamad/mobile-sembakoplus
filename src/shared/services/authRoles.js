export function isCustomerAccount(user) {
  const roles = user?.roles ?? [];
  return roles.includes("customer") && !roles.includes("courier");
}

export function isCourierAccount(user) {
  const roles = user?.roles ?? [];
  return roles.includes("courier") && !roles.includes("customer");
}
