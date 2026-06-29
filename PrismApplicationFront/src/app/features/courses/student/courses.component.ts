import { Component } from '@angular/core';

@Component({
  selector: 'app-courses-student',
  templateUrl: './courses.component.html',
  styleUrls: ['./courses.component.css']
})
export class CoursesStudentComponent {
  courses = [
    {
      title: 'Advanced Algorithms & Data Structures',
      instructor: 'Prof. Alice Dubois',
      instructorAvatar: 'https://i.prahttps://www.bing.com/images/search?view=detailV2&ccid=xqTDztuj&id=9776730D7785F6ED2FCAC8153DD135B4122F86BF&thid=OIP.xqTDztujlr4myoqjBy6gbwHaHa&mediaurl=https%3A%2F%2Fweteach.vn%2Fstatic%2Fimages%2Favatar%2Ffemale-instructor.png&cdnurl=https%3A%2F%2Fth.bing.com%2Fth%2Fid%2FR.c6a4c3cedba396be26ca8aa3072ea06f%3Frik%3Dv4YvErQ10T0VyA%26pid%3DImgRaw%26r%3D0&exph=1024&expw=1024&q=instructorAvatar%3A+%27https%3A%2F%2Fi.pravatar.cc%2F150%3Fu%3Dalice%27%2C&FORM=IRPRST&ck=15E4A2A8BF8CE2D03F31893B8F8554D6&selectedIndex=34&itb=0&cw=1375&ch=745&ajaxhist=0&ajaxserp=0vatar.cc/150?u=alice',
      level: 'Advanced',
      progress: 72,
      rating: 4.8,
      reviews: 1240,
      lessons: 12,
      duration: '14h 30m',
      thumbnail: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=400&h=300&fit=crop',
      isBookmarked: true
    },
    {
      title: 'Modern Database Systems & SQL',
      instructor: 'Prof. Marc Martin',
      instructorAvatar: 'https://i.pravatar.cc/150?u=marc',
      level: 'Intermediate',
      progress: 58,
      rating: 4.5,
      reviews: 850,
      lessons: 10,
      duration: '10h 15m',
      thumbnail: 'https://images.unsplash.com/photo-1544383335-c25f46393161?w=400&h=300&fit=crop',
      isBookmarked: false
    },
    {
      title: 'Computer Networks & Security',
      instructor: 'Prof. Sarah Bernard',
      instructorAvatar: 'https://i.pravatar.cc/150?u=sarah',
      level: 'Intermediate',
      progress: 45,
      rating: 4.7,
      reviews: 2100,
      lessons: 15,
      duration: '18h 45m',
      thumbnail: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc48?w=400&h=300&fit=crop',
      isBookmarked: true
    },
    {
      title: 'Cloud Computing Architecture',
      instructor: 'Prof. Jean Lefebvre',
      instructorAvatar: 'https://i.pravatar.cc/150?u=jean',
      level: 'Advanced',
      progress: 30,
      rating: 4.9,
      reviews: 1560,
      lessons: 8,
      duration: '12h 00m',
      thumbnail: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400&h=300&fit=crop',
      isBookmarked: false
    }
  ];
}
