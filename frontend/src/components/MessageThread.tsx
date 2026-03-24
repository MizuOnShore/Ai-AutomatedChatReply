import { Bot, UserRound } from 'lucide-react';

import { cn, initials } from '@/lib/utils';
import type { ConversationRecord } from '@/types/domain';

interface MessageThreadProps {
  conversation: ConversationRecord;
}

export function MessageThread({ conversation }: MessageThreadProps) {
  return (
    <section className="flex h-full min-h-0 flex-col bg-white">
      <div className="border-b border-stone-200 px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-lg font-semibold tracking-[-0.02em] text-stone-950">{conversation.subject}</p>
            <p className="mt-1 text-sm text-stone-500">
              {conversation.customerName} / {conversation.channel} / Received {conversation.receivedAt}
            </p>
          </div>
          <div className="text-right text-xs text-stone-400">
            <p>Assigned to</p>
            <p className="mt-1 font-medium text-stone-600">{conversation.assignedTeam}</p>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {conversation.messages.map((message) => {
          const isCustomer = message.author === 'customer';
          const isAi = message.author === 'ai';
          const badgeText = isCustomer ? conversation.customerName : isAi ? 'AI draft' : 'Human note';

          return (
            <div
              key={message.id}
              className={cn('flex gap-3', isCustomer ? 'justify-start' : 'justify-end')}
            >
              {isCustomer ? (
                <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-stone-900 text-xs font-semibold text-white">
                  {initials(conversation.customerName)}
                </div>
              ) : null}

              <div
                className={cn(
                  'max-w-[78%] border px-4 py-3',
                  isCustomer
                    ? 'border-stone-200 bg-white'
                    : isAi
                      ? 'border-[var(--brand)]/25 bg-[var(--brand-soft)] text-stone-900'
                      : 'border-stone-200 bg-stone-900 text-white',
                )}
              >
                <div className="flex items-center gap-2 text-xs">
                  {isCustomer ? (
                    <UserRound className="size-3.5 text-stone-400" />
                  ) : (
                    <Bot className={cn('size-3.5', isAi ? 'text-[var(--brand)]' : 'text-stone-300')} />
                  )}
                  <span className={cn('font-medium', !isCustomer && !isAi && 'text-stone-200')}>{badgeText}</span>
                  <span className={cn(isCustomer ? 'text-stone-400' : isAi ? 'text-[var(--brand)]' : 'text-stone-300')}>
                    {message.sentAt}
                  </span>
                </div>
                <p className={cn('mt-2 text-sm leading-6', !isCustomer && !isAi && 'text-stone-100')}>
                  {message.body}
                </p>
                {message.meta ? (
                  <p className={cn('mt-2 text-xs', isCustomer ? 'text-stone-400' : isAi ? 'text-[var(--brand)]' : 'text-stone-300')}>
                    {message.meta}
                  </p>
                ) : null}
              </div>

              {!isCustomer ? (
                <div
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-md text-xs font-semibold',
                    isAi ? 'bg-[var(--brand)] text-white' : 'bg-stone-200 text-stone-700',
                  )}
                >
                  {isAi ? 'AI' : 'OP'}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
