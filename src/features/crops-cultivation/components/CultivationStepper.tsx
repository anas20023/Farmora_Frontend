'use client';

import { CheckCircle2, Circle } from 'lucide-react';
import {
    CULTIVATION_STAGES,
    getStageIndex,
} from '@/features/crops-cultivation/schemas';
import type { CultivationStage } from '@/features/crops-cultivation/types';

interface CultivationStepperProps {
    currentStage: CultivationStage;
}

export function CultivationStepper({ currentStage }: CultivationStepperProps) {
    const activeIndex = getStageIndex(currentStage);

    return (
        <div
            aria-label="Cultivation stage progress"
            className="rounded-lg border border-border bg-surface p-4 sm:p-6"
        >
            <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-base font-bold text-foreground">
                    Cultivation Stage Progression
                </h2>
                <span className="text-xs font-semibold text-accent">
                    Stage {activeIndex + 1} of {CULTIVATION_STAGES.length}
                </span>
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                {CULTIVATION_STAGES.map((stage, index) => {
                    const isCompleted = index < activeIndex;
                    const isCurrent = index === activeIndex;

                    return (
                        <li
                            key={stage.key}
                            aria-current={isCurrent ? 'step' : undefined}
                            className={`rounded-md border p-3 transition-colors ${
                                isCurrent
                                    ? 'border-accent bg-accent/10'
                                    : isCompleted
                                      ? 'border-success/40 bg-success/5'
                                      : 'border-border bg-surface-secondary/30'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-1.5">
                                <span className="text-[11px] font-mono text-muted">
                                    0{index + 1}
                                </span>
                                {isCompleted || isCurrent ? (
                                    <CheckCircle2
                                        className={`size-4 shrink-0 ${
                                            isCurrent
                                                ? 'text-accent'
                                                : 'text-success'
                                        }`}
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Circle
                                        className="size-4 shrink-0 text-muted/40"
                                        aria-hidden="true"
                                    />
                                )}
                            </div>
                            <p
                                className={`mt-2 text-xs font-bold leading-snug ${
                                    isCurrent
                                        ? 'text-accent'
                                        : isCompleted
                                          ? 'text-foreground'
                                          : 'text-muted'
                                }`}
                            >
                                {stage.label}
                            </p>
                            <p className="mt-1 text-[11px] text-muted leading-snug">
                                {stage.description}
                            </p>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
