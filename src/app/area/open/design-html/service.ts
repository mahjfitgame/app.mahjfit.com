// file: src/app/area/open/design-html/service.ts
import { inject, Service } from "@angular/core";
import { ContextProfileService } from "@libs/context-profile/service";
import { DesignHtmlLoveReasonType, DesignHtmlWorkoutFeatureType } from "@area/open/design-html/type";

/**
 * @DesignHtmlService
 */
@Service({ autoProvided: false })
export class DesignHtmlService {

    // ████ DEPENDENCIES ████████████████████████████████████████████████

    public readonly ctxp = inject(ContextProfileService);

    constructor() {}

    // ████ CONTENT █████████████████████████████████████████████████████

    /**
     * "Your Daily MahjFit Workout" list (section 2).
     * Static for now; when it comes from the API only this method changes.
     */
    public workoutFeatures(): DesignHtmlWorkoutFeatureType[] {
        return [
            {
                title: 'Practice solo or with friends',
                text: 'Practice against bots or invite friends to a private game.',
            },
            {
                title: 'Try 2-player Siamese',
                text: 'Two hands. More strategy. A fresh challenge.',
            },
            {
                title: 'Make every game count',
                text: 'Earn winning-hand points, build daily streaks, and take on Weekly Workout Challenges.',
            },
            {
                title: 'Enjoy ad-free play',
                text: 'Keep your attention on the game.',
            },
        ];
    }

    /**
     * "Why You'll Love It" cards (section 3).
     * Static for now; when it comes from the API only this method changes.
     */
    public loveReasons(): DesignHtmlLoveReasonType[] {
        return [
            {
                icon: '/assets/home/brain-icon.svg',
                title: 'Keep your mind active',
                text: 'Put memory, focus, and strategic thinking to work with every hand.',
            },
            {
                icon: '/assets/home/target-icon.svg',
                title: 'Bring practice to the table',
                text: 'Build familiarity with different hands and practice between games or lessons with your mahjong teacher.',
            },
            {
                icon: '/assets/home/progress-icon.svg',
                title: 'See your progress grow',
                text: 'Track points, follow your Fit Meter, and climb Fit Levels.',
            },
        ];
    }
}
