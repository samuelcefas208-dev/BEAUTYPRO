/**
 * Etapa 2 — política de cancelamento (domínio puro)
 */
import { describe, it, expect } from 'vitest';
import {
  isVendaCancelada,
  vendaAgeMinutes,
  evaluateCancelPolicy,
  buildReversalMovement,
} from '../src/domain/pure/cancelamento-policy.mjs';

function venda(over) {
  return Object.assign(
    {
      id: 'v1',
      tipo: 'venda',
      valor: 10000,
      status: 'activo',
      created_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      descricao: 'Corte',
    },
    over || {},
  );
}

describe('cancelamento-policy', () => {
  it('detecta cancelada', () => {
    expect(isVendaCancelada({ status: 'cancelado' })).toBe(true);
    expect(isVendaCancelada({ estado: 'anulada' })).toBe(true);
    expect(isVendaCancelada({ status: 'activo' })).toBe(false);
  });

  it('calcula idade em minutos', () => {
    const mov = venda({
      created_at: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    });
    const age = vendaAgeMinutes(mov, new Date());
    expect(age).toBeGreaterThan(19);
    expect(age).toBeLessThan(21);
  });

  it('bloqueia offline', () => {
    const r = evaluateCancelPolicy({
      mov: venda(),
      actor: { is_owner: true },
      online: false,
      motivo: 'erro',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('OFFLINE');
  });

  it('exige motivo', () => {
    const r = evaluateCancelPolicy({
      mov: venda(),
      actor: { is_owner: true },
      online: true,
      motivo: '  ',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('NEED_MOTIVO');
  });

  it('owner cancela dentro da janela', () => {
    const r = evaluateCancelPolicy({
      mov: venda(),
      actor: { is_owner: true },
      online: true,
      motivo: 'Cliente desistiu',
    });
    expect(r.ok).toBe(true);
    expect(r.withinWindow).toBe(true);
  });

  it('Opção B: >15 min sem aprovar → NEED_APPROVAL', () => {
    const mov = venda({
      created_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    });
    const r = evaluateCancelPolicy({
      mov,
      actor: {
        schemaCaps: true,
        cancel_executar: true,
        cancel_aprovar: false,
        is_owner: false,
        role: 'gerente',
      },
      online: true,
      motivo: 'Erro de valor',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('NEED_APPROVAL');
  });

  it('Opção B: >15 min com aprovar exige chave', () => {
    const mov = venda({
      created_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    });
    const r = evaluateCancelPolicy({
      mov,
      actor: {
        schemaCaps: true,
        cancel_executar: true,
        cancel_aprovar: true,
        is_owner: false,
      },
      online: true,
      motivo: 'Erro',
      chave: '',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('NEED_KEY');
  });

  it('operador sem caps → FORBIDDEN', () => {
    const r = evaluateCancelPolicy({
      mov: venda(),
      actor: { schemaCaps: true, role: 'operador', is_owner: false },
      online: true,
      motivo: 'x',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('FORBIDDEN');
  });

  it('suspensão bloqueia não-owner', () => {
    const r = evaluateCancelPolicy({
      mov: venda(),
      actor: { is_owner: false, role: 'admin', schemaCaps: false },
      salon: { cancelamentos_suspensos: true },
      online: true,
      motivo: 'x',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('SUSPENDED');
  });

  it('buildReversalMovement preserva venda_id e valor', () => {
    const mov = venda({ valor: 25000, cliente: 'Ana' });
    const rev = buildReversalMovement(mov, {
      id: 'e1',
      motivo: 'teste',
      actorUserId: 'u1',
    });
    expect(rev.tipo).toBe('estorno_venda');
    expect(rev.venda_id).toBe('v1');
    expect(rev.valor).toBe(25000);
    expect(rev.sinal).toBe(-1);
    expect(rev.motivo).toBe('teste');
  });
});
