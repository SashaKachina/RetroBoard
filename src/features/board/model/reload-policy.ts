type ReloadPolicyInput = {
  silent: boolean;
  requestVersion: number;
  currentVersion: number;
};

export function shouldApplyBoardReloadResponse({
  silent,
  requestVersion,
  currentVersion,
}: ReloadPolicyInput) {
  return !silent || requestVersion === currentVersion;
}
