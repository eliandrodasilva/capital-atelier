import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Pencil, Trash2, Loader2, Plus, Users, UserPlus } from 'lucide-react';
import WalletService from '@/services/WalletService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import AlertMessage from '@/components/ui/AlertMessage';

const ROLE_LABELS = {
  OWNER: 'Proprietário',
  EDITOR: 'Editor',
  VIEWER: 'Visualizador',
};

const WalletsPage = () => {
  const {
    wallets,
    activeWallet,
    selectWallet,
    refreshWallets,
    loadingWallets,
  } = useOutletContext();

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [walletDialogOpen, setWalletDialogOpen] = useState(false);
  const [editingWalletId, setEditingWalletId] = useState(null);
  const [walletForm, setWalletForm] = useState({ name: '', description: '' });
  const [walletDialogError, setWalletDialogError] = useState('');
  const [savingWallet, setSavingWallet] = useState(false);

  const [membersWalletId, setMembersWalletId] = useState(null);
  const [members, setMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [membersSuccess, setMembersSuccess] = useState('');

  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'EDITOR' });
  const [inviting, setInviting] = useState(false);

  const [confirmAction, setConfirmAction] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const membersWallet = wallets.find((w) => w.id === membersWalletId) || null;
  const isMembersWalletOwner = membersWallet?.role === 'OWNER';

  const loadMembers = useCallback(async (walletId) => {
    if (!walletId) {
      setMembers([]);
      return;
    }

    setLoadingMembers(true);
    setMembersError('');
    try {
      const res = await WalletService.getMembers(walletId);
      setMembers(res.data || []);
    } catch (err) {
      setMembersError(
        err?.response?.data?.message ||
          'Não foi possível carregar os membros da carteira.'
      );
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  const handleOpenCreateWallet = () => {
    setWalletDialogError('');
    setEditingWalletId(null);
    setWalletForm({ name: '', description: '' });
    setWalletDialogOpen(true);
  };

  const handleOpenEditWallet = (wallet) => {
    setWalletDialogError('');
    setEditingWalletId(wallet.id);
    setWalletForm({
      name: wallet.name || '',
      description: wallet.description || '',
    });
    setWalletDialogOpen(true);
  };

  const handleCloseWalletDialog = (open) => {
    setWalletDialogOpen(open);
    if (!open) {
      setWalletDialogError('');
      setEditingWalletId(null);
      setWalletForm({ name: '', description: '' });
    }
  };

  const handleSubmitWallet = async (e) => {
    e.preventDefault();
    setWalletDialogError('');
    setError('');
    setSuccess('');

    if (!walletForm.name.trim()) {
      setWalletDialogError('O nome da carteira é obrigatório.');
      return;
    }

    setSavingWallet(true);
    try {
      const payload = {
        name: walletForm.name.trim(),
        description: walletForm.description.trim() || null,
      };

      if (editingWalletId) {
        await WalletService.update(editingWalletId, payload);
        setSuccess('Carteira atualizada.');
      } else {
        const res = await WalletService.create(payload);
        setSuccess('Carteira criada.');
        if (res.data?.id) {
          selectWallet(res.data.id);
        }
      }

      handleCloseWalletDialog(false);
      await refreshWallets();
    } catch (err) {
      setWalletDialogError(
        err?.response?.data?.message || 'Não foi possível salvar a carteira.'
      );
    } finally {
      setSavingWallet(false);
    }
  };

  const handleOpenMembers = (wallet) => {
    setMembersWalletId(wallet.id);
    setMembersError('');
    setMembersSuccess('');
    setShowInviteForm(false);
    setInviteForm({ email: '', role: 'EDITOR' });
    loadMembers(wallet.id);
  };

  const handleMembersSheetChange = (open) => {
    if (!open) {
      setMembersWalletId(null);
      setMembers([]);
      setMembersError('');
      setMembersSuccess('');
      setShowInviteForm(false);
      setInviteForm({ email: '', role: 'EDITOR' });
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!membersWallet) return;

    setMembersError('');
    setMembersSuccess('');

    if (!inviteForm.email.trim()) {
      setMembersError('Informe o e-mail do usuário para convidar.');
      return;
    }

    setInviting(true);
    try {
      await WalletService.addMember(membersWallet.id, {
        email: inviteForm.email.trim(),
        role: inviteForm.role,
      });
      setInviteForm({ email: '', role: 'EDITOR' });
      setShowInviteForm(false);
      setMembersSuccess('Membro adicionado à carteira.');
      await loadMembers(membersWallet.id);
    } catch (err) {
      setMembersError(
        err?.response?.data?.message ||
          'Não foi possível adicionar o membro. Verifique se o e-mail está cadastrado.'
      );
    } finally {
      setInviting(false);
    }
  };

  const handleUpdateRole = async (userId, nextRole) => {
    if (!membersWallet) return;
    setMembersError('');
    setMembersSuccess('');
    try {
      await WalletService.updateMemberRole(membersWallet.id, userId, {
        role: nextRole,
      });
      setMembersSuccess('Permissão do membro atualizada.');
      await loadMembers(membersWallet.id);
    } catch (err) {
      setMembersError(
        err?.response?.data?.message ||
          'Não foi possível atualizar a permissão do membro.'
      );
    }
  };

  const handleConfirmDestructive = async () => {
    if (!confirmAction) return;

    setConfirming(true);
    try {
      if (confirmAction.type === 'delete-wallet') {
        setError('');
        setSuccess('');
        await WalletService.delete(confirmAction.wallet.id);
        if (membersWalletId === confirmAction.wallet.id) {
          handleMembersSheetChange(false);
        }
        setSuccess('Carteira excluída.');
        setConfirmAction(null);
        await refreshWallets();
      } else if (confirmAction.type === 'remove-member' && membersWallet) {
        setMembersError('');
        setMembersSuccess('');
        await WalletService.removeMember(
          membersWallet.id,
          confirmAction.member.userId
        );
        setMembersSuccess('Membro removido da carteira.');
        setConfirmAction(null);
        await loadMembers(membersWallet.id);
      }
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        (confirmAction.type === 'delete-wallet'
          ? 'Não foi possível excluir a carteira.'
          : 'Não foi possível remover o membro.');

      if (confirmAction.type === 'delete-wallet') {
        setError(message);
      } else {
        setMembersError(message);
      }
      setConfirmAction(null);
    } finally {
      setConfirming(false);
    }
  };

  if (loadingWallets) {
    return (
      <div className="flex h-[60vh] w-full flex-col items-center justify-center gap-4">
        <Loader2 className="text-muted-foreground size-10 animate-spin" />
        <p className="text-muted-foreground text-sm">Carregando carteiras...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 sm:gap-6">
      <header className="border-border flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Carteiras
          </h1>
          {activeWallet && (
            <p className="text-muted-foreground mt-1 truncate text-sm">
              Carteira ativa: {activeWallet.name}
            </p>
          )}
        </div>

        <Button
          type="button"
          onClick={handleOpenCreateWallet}
          className="w-full cursor-pointer sm:w-auto"
        >
          <Plus data-icon="inline-start" />
          Nova carteira
        </Button>
      </header>

      <AlertMessage message={error} variant="error" />
      <AlertMessage message={success} variant="success" />

      {wallets.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
          {wallets.map((w) => {
            const isActive = activeWallet?.id === w.id;
            const isOwner = w.role === 'OWNER';

            return (
              <article
                key={w.id}
                className={`bg-card text-card-foreground flex flex-col justify-between gap-5 rounded-none border p-5 sm:p-6 ${
                  isActive ? 'border-foreground' : 'border-border'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-lg font-medium tracking-tight">
                      {w.name}
                    </h2>
                    <span className="border-border bg-secondary text-muted-foreground border px-2 py-0.5 text-xs font-medium">
                      {ROLE_LABELS[w.role] || w.role}
                    </span>
                    {isActive && (
                      <span className="border-foreground bg-primary text-primary-foreground border px-2 py-0.5 text-xs font-medium">
                        Ativa
                      </span>
                    )}
                  </div>

                  {w.description && (
                    <p className="text-muted-foreground mt-2 text-sm">
                      {w.description}
                    </p>
                  )}

                  <p className="text-muted-foreground mt-2 text-xs">
                    Proprietário: {w.ownerName || 'Você'}
                  </p>
                </div>

                <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {!isActive && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => selectWallet(w.id)}
                        className="cursor-pointer"
                      >
                        Usar carteira
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenMembers(w)}
                      className="cursor-pointer"
                    >
                      <Users data-icon="inline-start" />
                      Membros
                    </Button>
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleOpenEditWallet(w)}
                        aria-label={`Editar ${w.name}`}
                        className="cursor-pointer"
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={wallets.length <= 1}
                        onClick={() =>
                          setConfirmAction({
                            type: 'delete-wallet',
                            wallet: w,
                          })
                        }
                        aria-label={`Excluir ${w.name}`}
                        className="cursor-pointer"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="border-border bg-card text-muted-foreground rounded-none border p-8 text-center text-sm">
          Nenhuma carteira encontrada. Crie uma carteira para começar.
        </div>
      )}

      <Dialog open={walletDialogOpen} onOpenChange={handleCloseWalletDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingWalletId ? 'Editar carteira' : 'Nova carteira'}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {editingWalletId
                ? 'Atualize o nome e a descrição da carteira.'
                : 'Informe o nome e a descrição para criar uma carteira.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitWallet} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="wallet-name" className="text-muted-foreground">
                Nome
              </Label>
              <Input
                id="wallet-name"
                type="text"
                value={walletForm.name}
                onChange={(e) =>
                  setWalletForm({ ...walletForm, name: e.target.value })
                }
                placeholder="Ex.: Casa Compartilhada"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="wallet-desc" className="text-muted-foreground">
                Descrição
              </Label>
              <Input
                id="wallet-desc"
                type="text"
                value={walletForm.description}
                onChange={(e) =>
                  setWalletForm({ ...walletForm, description: e.target.value })
                }
                placeholder="Opcional"
              />
            </div>

            <AlertMessage message={walletDialogError} variant="error" />

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleCloseWalletDialog(false)}
                className="cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingWallet}
                className="cursor-pointer"
              >
                {savingWallet
                  ? 'Salvando...'
                  : editingWalletId
                    ? 'Salvar'
                    : 'Criar carteira'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Sheet
        open={Boolean(membersWallet)}
        onOpenChange={handleMembersSheetChange}
      >
        <SheetContent
          side="right"
          className="border-border bg-card text-card-foreground w-[min(92vw,30rem)] p-0"
        >
          <div className="border-border shrink-0 border-b px-5 py-4 pr-12">
            <SheetTitle className="truncate text-base">
              {membersWallet ? `Membros de ${membersWallet.name}` : 'Membros'}
            </SheetTitle>
            <SheetDescription className="mt-1 text-xs">
              {loadingMembers
                ? 'Carregando membros...'
                : `${members.length} ${members.length === 1 ? 'membro' : 'membros'}`}
            </SheetDescription>
          </div>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
            <AlertMessage message={membersError} variant="error" />
            <AlertMessage message={membersSuccess} variant="success" />

            {isMembersWalletOwner &&
              (showInviteForm ? (
                <form
                  onSubmit={handleInviteMember}
                  className="border-border bg-secondary/40 flex flex-col gap-3 border p-4"
                >
                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="invite-email"
                      className="text-muted-foreground"
                    >
                      E-mail do membro
                    </Label>
                    <Input
                      id="invite-email"
                      type="email"
                      value={inviteForm.email}
                      onChange={(e) =>
                        setInviteForm({ ...inviteForm, email: e.target.value })
                      }
                      placeholder="membro@email.com"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="invite-role"
                      className="text-muted-foreground"
                    >
                      Permissão
                    </Label>
                    <Select
                      value={inviteForm.role}
                      onValueChange={(value) =>
                        setInviteForm({ ...inviteForm, role: value })
                      }
                    >
                      <SelectTrigger id="invite-role">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="EDITOR">
                            Editor (lança e edita)
                          </SelectItem>
                          <SelectItem value="VIEWER">
                            Visualizador (somente leitura)
                          </SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowInviteForm(false);
                        setInviteForm({ email: '', role: 'EDITOR' });
                      }}
                      className="cursor-pointer"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={inviting}
                      className="cursor-pointer"
                    >
                      {inviting ? 'Adicionando...' : 'Adicionar'}
                    </Button>
                  </div>
                </form>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setMembersError('');
                    setMembersSuccess('');
                    setShowInviteForm(true);
                  }}
                  className="w-full cursor-pointer"
                >
                  <UserPlus data-icon="inline-start" />
                  Convidar membro
                </Button>
              ))}

            {loadingMembers ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="text-muted-foreground size-6 animate-spin" />
              </div>
            ) : members.length > 0 ? (
              <div className="divide-border divide-y">
                {members.map((m) => (
                  <div
                    key={m.userId}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {m.username}
                      </p>
                      <p className="text-muted-foreground truncate text-xs">
                        {m.email}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {isMembersWalletOwner && m.role !== 'OWNER' ? (
                        <Select
                          value={m.role}
                          onValueChange={(value) =>
                            handleUpdateRole(m.userId, value)
                          }
                        >
                          <SelectTrigger
                            size="sm"
                            aria-label={`Permissão de ${m.username}`}
                            className="w-40"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="EDITOR">Editor</SelectItem>
                              <SelectItem value="VIEWER">
                                Visualizador
                              </SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="border-border bg-secondary text-foreground border px-2 py-0.5 text-xs">
                          {ROLE_LABELS[m.role] || m.role}
                        </span>
                      )}

                      {isMembersWalletOwner && m.role !== 'OWNER' && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() =>
                            setConfirmAction({
                              type: 'remove-member',
                              member: m,
                            })
                          }
                          aria-label={`Remover ${m.username}`}
                          className="cursor-pointer"
                        >
                          <Trash2 />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground py-8 text-center text-sm">
                Nenhum membro encontrado nesta carteira.
              </p>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => {
          if (!open && !confirming) {
            setConfirmAction(null);
          }
        }}
      >
        <DialogContent showCloseButton={!confirming}>
          <DialogHeader>
            <DialogTitle>
              {confirmAction?.type === 'delete-wallet'
                ? 'Excluir carteira'
                : 'Remover membro'}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.type === 'delete-wallet'
                ? `A carteira "${confirmAction.wallet.name}" e seus lançamentos serão excluídos permanentemente.`
                : confirmAction?.type === 'remove-member' && membersWallet
                  ? `${confirmAction.member.username} perderá acesso à carteira "${membersWallet.name}".`
                  : ''}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={confirming}
              onClick={() => setConfirmAction(null)}
              className="cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={confirming}
              onClick={handleConfirmDestructive}
              className="cursor-pointer"
            >
              {confirming
                ? confirmAction?.type === 'delete-wallet'
                  ? 'Excluindo...'
                  : 'Removendo...'
                : confirmAction?.type === 'delete-wallet'
                  ? 'Excluir'
                  : 'Remover'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WalletsPage;
