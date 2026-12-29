-- O convidado precisa ver o proprio convite para aceita-lo no dashboard.
-- A unica policy de SELECT existente libera owner/admin da organizacao, e o
-- convidado ainda nao e membro: `userInvites` no Dashboard sempre vinha vazio
-- e o botao "Aceitar Convite" nunca aparecia.
-- Le so a propria linha (e-mail do JWT), so convite aberto e no prazo.
CREATE POLICY "Invitee can view own pending invite"
ON public.organization_invites FOR SELECT
TO authenticated
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  AND accepted_at IS NULL
  AND expires_at > now()
);
