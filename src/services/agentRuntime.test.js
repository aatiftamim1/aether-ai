import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ agentChat: vi.fn() }));

vi.mock('./llm.js', () => ({ agentChat: mocks.agentChat }));
vi.mock('./imageService.js', () => ({ generateImage: vi.fn() }));
vi.mock('./memoryService.js', () => ({ getActiveMemoryContext: vi.fn(async () => '') }));
vi.mock('./attachmentService.js', () => ({ readAttachmentContent: vi.fn(async () => null) }));
vi.mock('./projectService.js', () => ({ createProject: vi.fn(), addProjectFile: vi.fn() }));

const { runAgent } = await import('./agentRuntime.js');

describe('runAgent step budget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.agentChat.mockImplementation(async ({ tools }) => {
      if (tools?.length) {
        return {
          choices: [{
            message: {
              content: null,
              tool_calls: [{
                id: 'call-1',
                type: 'function',
                function: { name: 'calculator', arguments: '{"expression":"1+1"}' },
              }],
            },
          }],
        };
      }
      return { choices: [{ message: { content: 'done' } }] };
    });
  });

  it('clamps maxSteps to the 8-step core-agent maximum', async () => {
    const result = await runAgent({ goal: 'Keep calling calculator', maxSteps: 100 });

    const toolRounds = mocks.agentChat.mock.calls.filter(([arg]) => arg.tools?.length > 0);
    expect(toolRounds).toHaveLength(8);
    expect(result.steps).toBe(9);
    expect(result.budgetReached).toBe(true);
    expect(result.content).toBe('done');
  });

  it('still performs a no-tools final synthesis after a lower caller-provided budget', async () => {
    const result = await runAgent({ goal: 'Keep calling calculator', maxSteps: 1 });

    const toolRounds = mocks.agentChat.mock.calls.filter(([arg]) => arg.tools?.length > 0);
    const finalSynthesis = mocks.agentChat.mock.calls.filter(([arg]) => arg.tools?.length === 0);
    expect(toolRounds).toHaveLength(1);
    expect(finalSynthesis).toHaveLength(1);
    expect(finalSynthesis[0][0].toolChoice).toBe('none');
    expect(result.steps).toBe(2);
  });

  it('does not expose memory tool when agent memory is disabled', async () => {
    mocks.agentChat.mockResolvedValueOnce({ choices: [{ message: { content: 'ok' } }] });
    await runAgent({ goal: 'test', agent: { name: 'A', tools: ['memory', 'calculator'], memoryEnabled: false } });
    const firstCall = mocks.agentChat.mock.calls[0][0];
    const names = (firstCall.tools || []).map((t) => t.function.name);
    expect(names).not.toContain('memory');
    expect(names).toContain('calculator');
  });

  it('keeps conversation history before the current goal', async () => {
    mocks.agentChat.mockResolvedValueOnce({ choices: [{ message: { content: 'chronology ok' } }] });
    await runAgent({
      goal: 'current goal',
      history: [
        { role: 'user', content: 'earlier question' },
        { role: 'assistant', content: 'earlier answer' },
      ],
      agent: { name: 'No tools', tools: [] },
    });
    const sent = mocks.agentChat.mock.calls[0][0].messages;
    expect(sent[0]).toEqual({ role: 'user', content: 'earlier question' });
    expect(sent[1]).toEqual({ role: 'assistant', content: 'earlier answer' });
    expect(sent[2].role).toBe('user');
    expect(sent[2].content).toContain('[Goal]\ncurrent goal');
  });
});
