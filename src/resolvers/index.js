import Resolver from '@forge/resolver';
import { addComment } from '../actions';

const resolver = new Resolver();

resolver.define('getText', (req) => {
  console.log(req);
  return 'Hello, world!';
});

export const handler = resolver.getDefinitions();

const panelResolver = new Resolver();

panelResolver.define('postComment', async (req) => {
  const { issueKey, comment, scores } = req.payload;
  await addComment({ issueKey, comment, scores });
  return { success: true };
});

export const panelHandler = panelResolver.getDefinitions();
