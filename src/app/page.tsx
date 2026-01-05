import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { getPrismaClient } from "@/lib/db";
import { IconTrendingUp } from "@tabler/icons-react";
import Link from "next/link";

const cards = [
  {
    genre: "Computer Science",
    title: "機械学習",
    description: "データから学習するアルゴリズム",
    icon: IconTrendingUp,
    badge: "hot",
    link: "/roadmap/machine-learning",
  },
];

export default async function Home() {
	const topics = await getPrismaClient().topic.findMany({
    include: {
      related: {
        include: {
          relatedTopic: true,
        },
      },
      roadmaps: true,
      roadmapTopics: true,
    },
  })
	console.log(topics)

	return (
		<>
		<h1 className="text-4xl font-semibold tabular-nums @[250px]/card:text-3xl text-center mb-2">
			Roadmaps
		</h1>
		<div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
			{cards.map((card) => (
				<Link href={card.link} key={card.title}>
					<Card className="@container/card">
						<CardHeader>
							<CardDescription>{card.genre}</CardDescription>
							<CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
								{card.title}
							</CardTitle>
							<CardAction>
								<Badge variant="outline">
									<IconTrendingUp /> hot
								</Badge>
							</CardAction>
						</CardHeader>
						<CardFooter className="flex-col items-start gap-1.5 text-sm">
							<div className="line-clamp-1 flex gap-2 font-medium">
								{card.description}
							</div>
						</CardFooter>
					</Card>
				</Link>
			))}
		</div>
	</>
	);
}
