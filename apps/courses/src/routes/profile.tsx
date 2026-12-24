import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	Label,
} from "@nachee/ui";
import { createFileRoute } from "@tanstack/react-router";
import { usePlayerPreferencesStore } from "@/stores/player-preferences-store";

function ProfilePage() {
	const { playbackRate, captionsEnabled, setPlaybackRate, setCaptionsEnabled } =
		usePlayerPreferencesStore();

	return (
		<div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
			<h1 className="text-display-section text-purple-deep">
				Learner Profile &amp; Preferences
			</h1>
			<Card>
				<CardHeader>
					<CardTitle>Local Playback Preferences</CardTitle>
					<CardDescription>
						Stored locally in Zustand for the upcoming Video.js 10 custom
						player.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="space-y-1.5">
						<Label htmlFor="playbackRate">Default playback speed</Label>
						<select
							id="playbackRate"
							value={playbackRate}
							onChange={(e) => setPlaybackRate(Number(e.target.value))}
							className="flex min-h-11 w-full max-w-xs rounded-[var(--radius-control)] border border-border-strong bg-canvas px-3.5 py-2 text-base"
						>
							<option value={0.75}>0.75x</option>
							<option value={1}>1.0x (Normal)</option>
							<option value={1.25}>1.25x</option>
							<option value={1.5}>1.5x</option>
						</select>
					</div>
					<label className="flex min-h-11 cursor-pointer items-center gap-3 text-base font-medium">
						<input
							type="checkbox"
							checked={captionsEnabled}
							onChange={(e) => setCaptionsEnabled(e.target.checked)}
							className="size-5 accent-purple-brand"
						/>
						Enable WebVTT captions by default
					</label>
				</CardContent>
			</Card>
		</div>
	);
}

export const Route = createFileRoute("/profile")({
	component: ProfilePage,
});
