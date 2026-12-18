const STORAGE_KEY = 'aomu_haircut_app_v1';

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatTime(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function daysAgo(days, hour = 11, minute = 15) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return formatTime(d);
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyState(storeName = '青木造型', passcode = '') {
  return {
    version: 1,
    storeName: storeName || '青木造型',
    passcode: passcode || '',
    isDemo: false,
    members: [],
    logs: [],
  };
}

export function createDemoState(storeName = '青木造型', passcode = '') {
  const m1 = {
    id: 'm_demo_1',
    name: '陈先生',
    phone: '13812346688',
    note: '短发，两侧铲短',
    remaining: 8,
    totalRecharged: 10,
    totalUsed: 2,
    totalPaid: 200,
    updatedAt: formatTime(),
  };
  const m2 = {
    id: 'm_demo_2',
    name: '林女士',
    phone: '13951782299',
    note: '长发修剪发尾',
    remaining: 1,
    totalRecharged: 10,
    totalUsed: 9,
    totalPaid: 200,
    updatedAt: daysAgo(1, 16, 40),
  };
  const m3 = {
    id: 'm_demo_3',
    name: '王师傅',
    phone: '',
    note: '只剪发',
    remaining: 5,
    totalRecharged: 10,
    totalUsed: 5,
    totalPaid: 180,
    updatedAt: daysAgo(3, 10, 20),
  };

  const logs = [
    {
      id: 'l_demo_1',
      memberId: m1.id,
      memberName: m1.name,
      type: 'use',
      visits: 1,
      amount: 0,
      remainingAfter: 8,
      time: formatTime(),
      note: '',
    },
    {
      id: 'l_demo_2',
      memberId: m2.id,
      memberName: m2.name,
      type: 'use',
      visits: 1,
      amount: 0,
      remainingAfter: 1,
      time: daysAgo(1, 16, 40),
      note: '',
    },
    {
      id: 'l_demo_3',
      memberId: m1.id,
      memberName: m1.name,
      type: 'recharge',
      visits: 10,
      amount: 200,
      remainingAfter: 10,
      time: daysAgo(5, 14, 10),
      note: '充10次200元',
    },
  ];

  return {
    version: 1,
    storeName: storeName || '青木造型',
    passcode: passcode || '',
    isDemo: true,
    members: [m1, m2, m3],
    logs,
  };
}

export function loadAppData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.logs)) {
        return {
          version: 1,
          storeName: String(parsed.storeName || '青木造型'),
          passcode: String(parsed.passcode || ''),
          isDemo: Boolean(parsed.isDemo),
          members: parsed.members,
          logs: parsed.logs,
        };
      }
    }
  } catch {
    // ignore storage read failure
  }
  const initial = createDemoState();
  saveAppData(initial);
  return initial;
}

export function saveAppData(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function createMember(state, { name, phone = '', note = '', visits = 0, amount = 0 }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('请输入顾客姓名');
  const v = Math.max(0, Math.floor(Number(visits) || 0));
  const amt = Math.max(0, Number(amount) || 0);
  const now = formatTime();

  const member = {
    id: uid('m'),
    name: cleanName,
    phone: String(phone || '').trim(),
    note: String(note || '').trim(),
    remaining: v,
    totalRecharged: v,
    totalUsed: 0,
    totalPaid: amt,
    updatedAt: now,
  };

  const logs = [...state.logs];
  if (v > 0) {
    logs.unshift({
      id: uid('l'),
      memberId: member.id,
      memberName: member.name,
      type: 'create',
      visits: v,
      amount: amt,
      remainingAfter: v,
      time: now,
      note: amt > 0 ? `新客充值 ${v} 次（¥${amt}）` : `新客充值 ${v} 次`,
    });
  }

  const next = {
    ...state,
    isDemo: false,
    members: [member, ...state.members],
    logs,
  };
  saveAppData(next);
  return { next, member, log: logs[0] };
}

export function rechargeMember(state, memberId, { visits, amount = 0, note = '' }) {
  const v = Math.floor(Number(visits) || 0);
  if (v <= 0) throw new Error('充值次数至少为 1 次');
  const amt = Math.max(0, Number(amount) || 0);
  const now = formatTime();

  let updatedMember = null;
  const members = state.members.map((m) => {
    if (m.id !== memberId) return m;
    updatedMember = {
      ...m,
      remaining: m.remaining + v,
      totalRecharged: (m.totalRecharged || 0) + v,
      totalPaid: Number(((m.totalPaid || 0) + amt).toFixed(2)),
      updatedAt: now,
    };
    return updatedMember;
  });
  if (!updatedMember) throw new Error('未找到该顾客');

  const log = {
    id: uid('l'),
    memberId: updatedMember.id,
    memberName: updatedMember.name,
    type: 'recharge',
    visits: v,
    amount: amt,
    remainingAfter: updatedMember.remaining,
    time: now,
    note: String(note || '').trim() || (amt > 0 ? `充值 ${v} 次（¥${amt}）` : `充值 ${v} 次`),
  };

  const next = {
    ...state,
    isDemo: false,
    members,
    logs: [log, ...state.logs],
  };
  saveAppData(next);
  return { next, member: updatedMember, log };
}

export function useHaircut(state, memberId) {
  const target = state.members.find((m) => m.id === memberId);
  if (!target) throw new Error('未找到该顾客');
  if (target.remaining <= 0) throw new Error(`${target.name} 剩余次数为 0，请先充值`);

  const now = formatTime();
  const updatedMember = {
    ...target,
    remaining: target.remaining - 1,
    totalUsed: (target.totalUsed || 0) + 1,
    updatedAt: now,
  };

  const log = {
    id: uid('l'),
    memberId: updatedMember.id,
    memberName: updatedMember.name,
    type: 'use',
    visits: 1,
    amount: 0,
    remainingAfter: updatedMember.remaining,
    time: now,
    note: '',
  };

  const next = {
    ...state,
    isDemo: false,
    members: state.members.map((m) => (m.id === memberId ? updatedMember : m)),
    logs: [log, ...state.logs],
  };
  saveAppData(next);
  return { next, member: updatedMember, log };
}

export function undoLog(state, logId) {
  const log = state.logs.find((l) => l.id === logId);
  if (!log) throw new Error('该记录已不存在');

  const member = state.members.find((m) => m.id === log.memberId);
  if (!member) throw new Error('该顾客已被删除，无法撤销');

  if (log.type === 'use') {
    const updated = {
      ...member,
      remaining: member.remaining + log.visits,
      totalUsed: Math.max(0, (member.totalUsed || 0) - log.visits),
      updatedAt: formatTime(),
    };
    const next = {
      ...state,
      members: state.members.map((m) => (m.id === member.id ? updated : m)),
      logs: state.logs.filter((l) => l.id !== logId),
    };
    saveAppData(next);
    return { next, message: `已撤销 ${member.name} 的剪发扣次，恢复至 ${updated.remaining} 次` };
  }

  if (log.type === 'recharge' || log.type === 'create') {
    if (member.remaining < log.visits) {
      throw new Error(`该顾客当前仅剩 ${member.remaining} 次，部分次数已剪发使用，无法直接撤销这笔充值`);
    }
    if (log.type === 'create' && (member.totalUsed || 0) === 0 && member.remaining === log.visits) {
      const next = {
        ...state,
        members: state.members.filter((m) => m.id !== member.id),
        logs: state.logs.filter((l) => l.id !== logId),
      };
      saveAppData(next);
      return { next, message: `已撤销新客办卡并删除 ${member.name}` };
    }
    const updated = {
      ...member,
      remaining: Math.max(0, member.remaining - log.visits),
      totalRecharged: Math.max(0, (member.totalRecharged || 0) - log.visits),
      totalPaid: Math.max(0, Number(((member.totalPaid || 0) - (log.amount || 0)).toFixed(2))),
      updatedAt: formatTime(),
    };
    const next = {
      ...state,
      members: state.members.map((m) => (m.id === member.id ? updated : m)),
      logs: state.logs.filter((l) => l.id !== logId),
    };
    saveAppData(next);
    return { next, message: `已撤销 ${member.name} 的充值，剩余 ${updated.remaining} 次` };
  }

  return { next: state, message: '已取消' };
}

export function updateMember(state, memberId, { name, phone = '', note = '' }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('顾客姓名不能为空');
  let updated = null;
  const members = state.members.map((m) => {
    if (m.id !== memberId) return m;
    updated = {
      ...m,
      name: cleanName,
      phone: String(phone || '').trim(),
      note: String(note || '').trim(),
      updatedAt: formatTime(),
    };
    return updated;
  });
  if (!updated) throw new Error('未找到该顾客');
  const next = { ...state, members };
  saveAppData(next);
  return { next, member: updated };
}

export function deleteMember(state, memberId) {
  const next = {
    ...state,
    members: state.members.filter((m) => m.id !== memberId),
    logs: state.logs.filter((l) => l.memberId !== memberId),
  };
  saveAppData(next);
  return next;
}

export function updateSettings(state, { storeName, passcode }) {
  const next = {
    ...state,
    storeName: storeName !== undefined ? (String(storeName).trim() || '青木造型') : state.storeName,
    passcode: passcode !== undefined ? String(passcode).trim() : state.passcode,
  };
  saveAppData(next);
  return next;
}

export function exportBackupFile(state) {
  const date = todayStr();
  const filename = `${state.storeName || '青木造型'}-次卡备份-${date}.json`;
  const jsonText = JSON.stringify(state, null, 2);
  if (typeof window !== 'undefined' && window.AndroidBackup && typeof window.AndroidBackup.saveJson === 'function') {
    window.AndroidBackup.saveJson(filename, jsonText);
    return;
  }
  const blob = new Blob([jsonText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupFile(text) {
  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.members)) {
    throw new Error('备份文件格式不正确');
  }
  const clean = {
    version: 1,
    storeName: String(parsed.storeName || '青木造型'),
    passcode: String(parsed.passcode || ''),
    isDemo: Boolean(parsed.isDemo),
    members: parsed.members.map((m) => ({
      id: m.id || uid('m'),
      name: String(m.name || '未命名'),
      phone: String(m.phone || ''),
      note: String(m.note || ''),
      remaining: Math.max(0, Math.floor(Number(m.remaining) || 0)),
      totalRecharged: Math.max(0, Math.floor(Number(m.totalRecharged ?? m.remaining) || 0)),
      totalUsed: Math.max(0, Math.floor(Number(m.totalUsed) || 0)),
      totalPaid: Math.max(0, Number(m.totalPaid) || 0),
      updatedAt: m.updatedAt || formatTime(),
    })),
    logs: Array.isArray(parsed.logs) ? parsed.logs : [],
  };
  saveAppData(clean);
  return clean;
}

export function clearAllData(state) {
  const next = createEmptyState(state.storeName, state.passcode);
  saveAppData(next);
  return next;
}
