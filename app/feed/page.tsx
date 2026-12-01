import Feed from '../components/Feed';
import Navbar from '../components/Navbar';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Community Feed — SeedFinder AI',
  description: 'Share Minecraft seeds, bases, and discoveries with the SeedFinder community.',
};

export default function FeedPage() {
  return (
    <>
      <Navbar activeTab="feed" />
      <Feed myPosts={false} />
    </>
  );
}
