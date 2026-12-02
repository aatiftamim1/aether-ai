import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./llm.js', () => ({ agentChat: vi.fn() }));
vi.mock('./imageService.js', () => ({ generateImage: vi.fn() }));
vi.mock('./memoryService.js', () => ({ getActiveMemoryContext: vi.fn() }));
vi.mock('./attachmentService.js', () => ({ readAttachmentContent: vi.fn() }));
vi.mock('./projectService.js', () => ({ createProject: vi.fn(), addProjectFile: vi.fn() }));

import { agentChat } from './llm.js';
import { readAttachmentContent } from './attachmentService.js';
import { runAgent } from './agentRuntime.js';

describe('agentRuntime safety boundaries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('caps the tool loop at eight calls even if a larger budget is requested', async () => {
    let toolCalls = 0;
    agentChat.mockImplementation(async ({ tools }) => {
      if (tools?.length) {
        toolCalls += 1;
        return {
          choices: [{
            message: {
              content: null,
              tool_calls: [{
                id: `calculator-${toolCalls}`,
                type: 'function',
                function: { name: 'calculator', arguments: '{"expression":"1+1"}' },
              }],
            },
          }],
        };
      }
      return { choices: [{ message: { content: 'Budget reached; reporting actual tool results.' } }] };
    });

    const result = await runAgent({ goal: 'Calculate repeatedly', maxSteps: 100 });

    expect(toolCalls).toBe(8);
    expect(agentChat).toHaveBeenCalledTimes(9); // eight tool turns plus final synthesis
    expect(result.steps).toBe(9);
    expect(result.budgetReached).toBe(true);
  });

  it('does not read a different attachment when the requested name is missing', async () => {
    agentChat
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: null,
            tool_calls: [{
              id: 'read-missing',
              type: 'function',
              function: { name: 'read_file', arguments: '{"name":"missing.txt"}' },
            }],
          },
        }],
      })
      .mockResolvedValueOnce({ choices: [{ message: { content: 'The requested attachment was not found.' } }] });

    const result = await runAgent({
      goal: 'Read missing.txt',
      attachments: [{ id: 'attached-1', name: 'actual.txt' }],
      maxSteps: 2,
    });

    expect(readAttachmentContent).not.toHaveBeenCalled();
    expect(JSON.parse(result.toolResults[0].content)).toEqual({ error: 'No matching attachment.' });
  });
});
