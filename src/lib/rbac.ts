export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  operatorId: string;
}

export function canAccessOperator(user: Pick<SessionUser, "operatorId">, operatorId: string): boolean {
  return Boolean(user.operatorId) && user.operatorId === operatorId;
}

export function canAccessItinerary(
  user: Pick<SessionUser, "operatorId">,
  itinerary: { operatorId: string },
): boolean {
  return canAccessOperator(user, itinerary.operatorId);
}

/**
 * Guards are also enforced in every server action/route via requireUser() and
 * operator-scoped queries; this module gives the tests a single source of truth.
 */
export function assertOperatorAccess(
  user: Pick<SessionUser, "operatorId">,
  operatorId: string,
): void {
  if (!canAccessOperator(user, operatorId)) {
    throw new Error("You do not have access to this record.");
  }
}
