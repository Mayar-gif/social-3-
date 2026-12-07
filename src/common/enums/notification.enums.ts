export enum NotificationTypeEnum {
  likePost = 'like_post',
  likeComment = 'like_comment',
  commentPost = 'comment_post',
  replyComment = 'reply_comment',
  follow = 'follow',
  followRequest = 'follow_request',
}

export enum NotificationTargetModelEnum {
  post = 'Post',
  comment = 'Comment',
  user = 'User',
}
