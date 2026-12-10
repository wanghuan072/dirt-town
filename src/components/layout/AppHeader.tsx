import { navigation } from '@/config/site';
import { pages } from '@/lib/data/content';
import HeaderMenu from './HeaderMenu';
export default function AppHeader() {
  return <HeaderMenu navigation={navigation} index={pages.map(({title,description,path})=>({title,description,path}))}/>;
}
